#!/usr/bin/env node
/**
 * perf-baseline.js — วัดเวลาตอบสนองของ endpoint หลัก (F-12, NFR-09)
 *
 * รัน: cd backend && npm run perf
 * Contract: docs/sprints/sprint-2/F-12-performance-baseline.md
 *
 * ขั้นตอน: ล้างข้อมูล perf_ เก่า → เตรียมข้อมูล (S-3) → เปิดแอปจริงบน 127.0.0.1 พอร์ตว่าง
 *          → login → วัดทีละ endpoint (S-5) → รายงาน (S-11) → ล้างข้อมูล perf_ (ทุกกรณี)
 * exit code: 0 ผ่านทุก endpoint, 1 มี endpoint ที่ p95 ≥ เกณฑ์, 2 ข้อผิดพลาดของการวัดหรือการตั้งค่า
 *
 * ใช้ฐานข้อมูลทดสอบเท่านั้น (PERF_DATABASE_URL หรือ TEST_DATABASE_URL) ไม่อ่าน DATABASE_URL (S-10)
 * รหัสผ่านในสคริปต์เป็นค่าสังเคราะห์ ใช้กับผู้ใช้ perf_ ที่สร้างและลบในการรันเดียวกันเท่านั้น
 */
const os = require('os');
const path = require('path');
const http = require('http');
const { execSync } = require('child_process');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const { summarize, evaluate, measure, resolveDatabaseUrl, readConfig } = require('./perf-lib');

const BACKEND_DIR = path.resolve(__dirname, '..');
const PERF_LIKE = 'perf\\_%'; // escape _ : ใน LIKE "_" แปลว่าอักษรใดก็ได้ (S-10)
const PASSWORD = 'Perf-Only-Pw-123';
const BCRYPT_COST = 10; // S-4: เท่ากับ create-user.js / seed.js
const PARTICIPANTS = 3; // S-3
const GOAL_DAYS = 365; // S-3: ยาวสุดตาม BR-04, 1 entry ต่อวันตาม BR-01
const ENTRY_MINUTES = 30;

/**
 * S-1 / S-2: รายการ endpoint หลัก เพิ่มรายการได้โดยไม่แก้ตรรกะการวัด
 * path ใช้ :id แทนเป้าหมายของ Participant คนแรก; before ทำงานนอกช่วงจับเวลา
 */
const ENDPOINTS = [
  {
    id: 'E1', method: 'POST', path: '/api/auth/login', expect: 200, auth: false,
    body: (ctx) => ({ username: ctx.username, password: PASSWORD }),
  },
  { id: 'E2', method: 'GET', path: '/api/auth/me', expect: 200 },
  { id: 'E3', method: 'GET', path: '/api/templates', expect: 200 },
  { id: 'E4', method: 'GET', path: '/api/goals', expect: 200 },
  { id: 'E5', method: 'GET', path: '/api/goals/:id', expect: 200 },
  { id: 'E6', method: 'GET', path: '/api/goals/:id/entries', expect: 200 },
  { id: 'E7', method: 'GET', path: '/api/goals/:id/progress', expect: 200 },
  {
    id: 'E8', method: 'POST', path: '/api/goals/:id/entries', expect: 201,
    body: (ctx) => ({ entry_date: ctx.today, minutes: ENTRY_MINUTES }),
    // S-8: ลบ entry วันนี้ก่อนทุกครั้ง (BR-01 ห้ามซ้ำวัน) เพื่อให้ POST ได้ 201 และขนาดข้อมูลคงที่
    before: (ctx) => ctx.pool.query(
      'DELETE FROM habit_entries WHERE goal_id = $1 AND entry_date = $2',
      [ctx.goalId, ctx.today]
    ),
  },
];

/** S-10: PERF_ENV_FILE ไฟล์เดียว หรือ backend/.env.test แล้ว .env.test ที่ root (ไม่ทับค่าที่มีอยู่) */
function loadEnvFiles() {
  if (process.env.PERF_ENV_FILE) {
    dotenv.config({ path: path.resolve(process.env.PERF_ENV_FILE) });
    return;
  }
  dotenv.config({ path: path.join(BACKEND_DIR, '.env.test') });
  dotenv.config({ path: path.join(BACKEND_DIR, '..', '.env.test') });
}

async function cleanup(pool) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `DELETE FROM habit_entries WHERE goal_id IN (
         SELECT g.id FROM goals g JOIN users u ON u.id = g.user_id WHERE u.username LIKE $1)`,
      [PERF_LIKE]
    );
    await client.query(
      'DELETE FROM goals WHERE user_id IN (SELECT id FROM users WHERE username LIKE $1)',
      [PERF_LIKE]
    );
    await client.query(
      'DELETE FROM activity_templates WHERE created_by IN (SELECT id FROM users WHERE username LIKE $1)',
      [PERF_LIKE]
    );
    // ลบเฉพาะ session ของผู้ใช้ perf_ ห้ามล้างทั้งตาราง (S-10)
    await client.query("DELETE FROM session WHERE sess->'user'->>'username' LIKE $1", [PERF_LIKE]);
    await client.query('DELETE FROM users WHERE username LIKE $1', [PERF_LIKE]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/** S-3 / S-4: PM 1, template 1 (1–960), Participant 3 คนละ 1 เป้าหมาย 365 วัน มี entry ครบทุกวัน */
async function seedData(pool, today) {
  const hash = await bcrypt.hash(PASSWORD, BCRYPT_COST);
  const addUser = async (username, role) => {
    const { rows } = await pool.query(
      'INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
      [username, `${username}@perf.local`, hash, role]
    );
    return rows[0].id;
  };

  const pmId = await addUser('perf_pm', 'pm');
  const { rows: [template] } = await pool.query(
    `INSERT INTO activity_templates (created_by, name, unit, min_value, max_value)
     VALUES ($1, 'perf_template', 'minutes', 1, 960) RETURNING id`,
    [pmId]
  );

  const goals = [];
  for (let i = 1; i <= PARTICIPANTS; i += 1) {
    const username = `perf_participant_${i}`;
    const userId = await addUser(username, 'participant');
    const { rows: [goal] } = await pool.query(
      `INSERT INTO goals (user_id, template_id, target_minutes, start_date, end_date, status)
       VALUES ($1, $2, $3, $4::date - $5::int, $4::date, 'active') RETURNING id`,
      [userId, template.id, GOAL_DAYS * ENTRY_MINUTES, today, GOAL_DAYS - 1]
    );
    await pool.query(
      `INSERT INTO habit_entries (goal_id, entry_date, minutes)
       SELECT $1, d::date, $2 FROM generate_series($3::date - $4::int, $3::date, interval '1 day') AS d`,
      [goal.id, ENTRY_MINUTES, today, GOAL_DAYS - 1]
    );
    goals.push({ username, goalId: goal.id });
  }
  return goals[0];
}

/** S-11: นับจริงจากฐานข้อมูล ไม่ใช่ค่าที่ตั้งใจสร้าง */
async function countData(pool) {
  const { rows: [row] } = await pool.query(
    `WITH pu AS (SELECT id FROM users WHERE username LIKE $1),
          pg AS (SELECT id FROM goals WHERE user_id IN (SELECT id FROM pu)),
          pe AS (SELECT goal_id, count(*) AS n FROM habit_entries
                 WHERE goal_id IN (SELECT id FROM pg) GROUP BY goal_id)
     SELECT (SELECT count(*) FROM pu)              AS users,
            (SELECT count(*) FROM pg)              AS goals,
            (SELECT coalesce(sum(n), 0) FROM pe)   AS entries,
            (SELECT coalesce(max(n), 0) FROM pe)   AS max_per_goal`,
    [PERF_LIKE]
  );
  return {
    users: Number(row.users),
    goals: Number(row.goals),
    entries: Number(row.entries),
    maxPerGoal: Number(row.max_per_goal),
  };
}

function gitCommit() {
  try {
    return execSync('git rev-parse --short HEAD', { cwd: BACKEND_DIR, stdio: ['ignore', 'pipe', 'ignore'] })
      .toString().trim();
  } catch {
    return 'unknown';
  }
}

async function environmentLine(pool) {
  const { rows: [pg] } = await pool.query("SELECT current_setting('server_version') AS v");
  const cpus = os.cpus();
  return [
    `time=${new Date().toISOString()}`,
    `node=${process.version}`,
    `os=${os.platform()}-${os.release()}-${os.arch()}`,
    `cpus=${cpus.length}`,
    `cpu="${(cpus[0] && cpus[0].model || 'unknown').trim()}"`,
    `postgres=${pg.v}`,
    `commit=${gitCommit()}`,
  ].join(' ');
}

function listen(app) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(app);
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function closeServer(server) {
  return new Promise((resolve) => {
    server.closeAllConnections();
    server.close(() => resolve());
  });
}

async function login(base, username) {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, password: PASSWORD }),
  });
  await res.arrayBuffer();
  const cookie = (res.headers.getSetCookie()[0] || '').split(';')[0];
  if (res.status !== 200 || !cookie) throw new Error(`login as ${username} returned ${res.status}`);
  return cookie;
}

/** หนึ่งคำขอที่จับเวลา: ส่งจนอ่าน body เสร็จ; status ผิดคาด = ข้อผิดพลาดของการวัด (S-9) */
function requestFn(base, endpoint, ctx) {
  const url = base + endpoint.path.replace(':id', String(ctx.goalId));
  return async () => {
    const headers = {};
    if (endpoint.auth !== false) headers.cookie = ctx.cookie;
    let body;
    if (endpoint.body) {
      headers['content-type'] = 'application/json';
      body = JSON.stringify(endpoint.body(ctx));
    }
    const res = await fetch(url, { method: endpoint.method, headers, body });
    await res.arrayBuffer();
    if (res.status !== endpoint.expect) {
      throw new Error(
        `${endpoint.id} ${endpoint.method} ${endpoint.path} returned ${res.status}, expected ${endpoint.expect}`
      );
    }
  };
}

const ms = (v) => `${v.toFixed(1)}ms`;

async function main() {
  loadEnvFiles();

  let config;
  try {
    const databaseUrl = resolveDatabaseUrl(process.env);
    config = readConfig(process.env);
    // แอปอ่าน DATABASE_URL ตอน require db.js จึงตั้งเป็นฐานข้อมูลทดสอบก่อน (ค่าเดิมถูกทิ้ง ไม่ถูกอ่าน)
    process.env.DATABASE_URL = databaseUrl;
  } catch (err) {
    console.error(`[perf] ${err.message}`);
    return 2;
  }
  if (!process.env.SESSION_SECRET) process.env.SESSION_SECRET = 'perf-only-session-secret-not-real';
  process.env.COOKIE_SECURE = 'false'; // วัดผ่าน http://127.0.0.1 ต้องได้ cookie กลับมา

  const pool = require('../src/db/db');
  const { createApp } = require('../src/app');
  const { todayBangkok } = require('../src/lib/dates');

  let server;
  let code;
  try {
    await cleanup(pool);
    const today = todayBangkok();
    const target = await seedData(pool, today);
    const counts = await countData(pool);

    server = await listen(createApp());
    const base = `http://127.0.0.1:${server.address().port}`;
    const ctx = { pool, today, username: target.username, goalId: target.goalId };
    ctx.cookie = await login(base, target.username);

    console.log('F-12 performance baseline (NFR-09)');
    console.log(`environment: ${await environmentLine(pool)}`);
    console.log(
      `data: users=${counts.users} goals=${counts.goals} entries=${counts.entries} max_per_goal=${counts.maxPerGoal}`
    );
    console.log(
      `config: requests=${config.requests} warmup=${config.warmup} threshold_p95_ms=${config.thresholdMs} mode=sequential`
    );

    const results = [];
    for (const endpoint of ENDPOINTS) {
      const before = endpoint.before ? () => endpoint.before(ctx) : undefined;
      const samples = await measure(requestFn(base, endpoint, ctx), {
        requests: config.requests, warmup: config.warmup, before,
      });
      const s = summarize(samples);
      const pass = s.p95 < config.thresholdMs;
      results.push({ id: endpoint.id, p95: s.p95 });
      console.log([
        endpoint.id,
        `${endpoint.method} ${endpoint.path}`.padEnd(30),
        `N=${s.count}`,
        `p50=${ms(s.p50)}`,
        `p95=${ms(s.p95)}`,
        `max=${ms(s.max)}`,
        pass ? 'PASS' : 'FAIL',
      ].join('  '));
    }

    const verdict = evaluate(results, config.thresholdMs);
    if (verdict.pass) {
      console.log(`RESULT: PASS (${results.length}/${results.length} endpoints p95 < ${config.thresholdMs} ms)`);
      code = 0;
    } else {
      console.log(
        `RESULT: FAIL (p95 >= ${config.thresholdMs} ms: ${verdict.failures.join(', ')})`
      );
      code = 1;
    }
  } catch (err) {
    console.error(`[perf] measurement error: ${err.message}`);
    code = 2;
  } finally {
    if (server) await closeServer(server);
    try {
      await cleanup(pool);
    } catch (err) {
      console.error(`[perf] cleanup failed: ${err.message}`);
      code = 2;
    }
    await pool.end().catch(() => {});
  }
  return code;
}

main().then((code) => {
  process.exitCode = code;
  // ให้ stdout ระบายจนหมดก่อน; ถ้ามี handle ค้าง (เช่น timer ของ session store) ให้ออกหลัง 1 วินาที
  setTimeout(() => process.exit(code), 1000).unref();
});
