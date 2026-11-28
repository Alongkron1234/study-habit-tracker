/**
 * perf-baseline.test.js — F-12 integration tests: รันสคริปต์วัดประสิทธิภาพจริงเป็น child process
 *
 * Contract: docs/sprints/sprint-2/F-12-performance-baseline.md v1.1 §4
 *   - TEST-F12-05: รันครบ E1–E8 ผ่าน, ข้อมูล 1,095 entry, ล้างข้อมูล perf_ หมด (AC-F12-01, 02, 04)
 *   - TEST-F12-06: เกณฑ์ต่ำมาก → exit 1 FAIL และยังล้างข้อมูล (AC-F12-04, 01)
 *   - TEST-F12-07: ไม่มี PERF_/TEST_DATABASE_URL → exit 2 ไม่ใช้ DATABASE_URL (AC-F12-05)
 *   - TEST-F12-09: ไม่แตะ perfx1 และ session ของผู้ใช้อื่น (AC-F12-05, 01)
 *
 * ใช้ N น้อย (S-12) และ PERF_P95_MS=10000 สำหรับเทสต์ที่คาดว่าผ่าน เพื่อตรวจว่าสคริปต์ทำงาน
 * ไม่ใช่ตัดสินความเร็วของเครื่องที่รันเทสต์
 */
require('./helpers/test-env');

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const pool = require('../src/db/db');
const { createApp } = require('../src/app');
const { createUser, loginAs } = require('./helpers/fixtures');

const BACKEND_DIR = path.resolve(__dirname, '..');
const SCRIPT = path.join(BACKEND_DIR, 'scripts', 'perf-baseline.js');
const LONG = 120000;

function runScript(extraEnv, { removeKeys = [] } = {}) {
  const env = { ...process.env, ...extraEnv };
  removeKeys.forEach((k) => { delete env[k]; });
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SCRIPT], { cwd: BACKEND_DIR, env });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

async function perfLeftovers() {
  const q = async (sql) => Number((await pool.query(sql)).rows[0].n);
  return {
    users: await q("SELECT count(*) AS n FROM users WHERE username LIKE 'perf\\_%'"),
    sessions: await q("SELECT count(*) AS n FROM session WHERE sess->'user'->>'username' LIKE 'perf\\_%'"),
  };
}

async function tableCounts() {
  const { rows } = await pool.query(`
    SELECT (SELECT count(*) FROM habit_entries)      AS entries,
           (SELECT count(*) FROM goals)              AS goals,
           (SELECT count(*) FROM activity_templates) AS templates`);
  return rows[0];
}

afterAll(async () => {
  await pool.end();
});

describe('F-12 perf-baseline script (child process)', () => {
  test('TEST-F12-05: วัดครบ E1–E8 ผ่าน, ข้อมูล 1,095 entry, ไม่เหลือข้อมูล perf_', async () => {
    const before = await tableCounts();
    const { code, stdout, stderr } = await runScript({
      PERF_REQUESTS: '20', PERF_WARMUP: '2', PERF_P95_MS: '10000',
    });

    // stderr อาจมีคำเตือนของ Node/dependency (เช่น DEP0169 บน Node 25) จึงตรวจเฉพาะข้อความของสคริปต์
    expect(code).toBe(0);
    expect(stderr).not.toMatch(/\[perf\]/);
    expect(stdout).toMatch(/\bentries=1095\b/);
    expect(stdout).toMatch(/\bmax_per_goal=365\b/);
    for (let i = 1; i <= 8; i += 1) {
      expect(stdout).toMatch(
        new RegExp(`^E${i}\\s.*\\bN=20\\b.*\\bp50=[\\d.]+.*\\bp95=[\\d.]+.*\\bmax=[\\d.]+.*\\bPASS$`, 'm')
      );
    }
    expect(stdout).toMatch(/^RESULT: PASS\b/m);

    expect(await perfLeftovers()).toEqual({ users: 0, sessions: 0 });
    expect(await tableCounts()).toEqual(before);
  }, LONG);

  test('TEST-F12-06: เกณฑ์ 0.001 ms → exit 1, มี FAIL, ยังล้างข้อมูลครบ', async () => {
    const before = await tableCounts();
    const { code, stdout } = await runScript({
      PERF_REQUESTS: '20', PERF_WARMUP: '2', PERF_P95_MS: '0.001',
    });

    expect(code).toBe(1);
    expect(stdout).toMatch(/^E\d\s.*\bFAIL$/m);
    expect(stdout).toMatch(/^RESULT: FAIL\b/m);

    expect(await perfLeftovers()).toEqual({ users: 0, sessions: 0 });
    expect(await tableCounts()).toEqual(before);
  }, LONG);

  test('TEST-F12-07: ไม่มี PERF_/TEST_DATABASE_URL → exit 2 และไม่ใช้ DATABASE_URL', async () => {
    const emptyEnv = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'f12-')), 'empty.env');
    fs.writeFileSync(emptyEnv, '');

    const { code, stdout, stderr } = await runScript(
      {
        PERF_ENV_FILE: emptyEnv,
        DATABASE_URL: 'postgresql://must-not-be-used:x@127.0.0.1:1/not_a_db',
      },
      { removeKeys: ['TEST_DATABASE_URL', 'PERF_DATABASE_URL'] }
    );

    expect(code).toBe(2);
    expect(stderr).toMatch(/PERF_DATABASE_URL/);
    expect(stderr).toMatch(/TEST_DATABASE_URL/);
    expect(stderr).toMatch(/DATABASE_URL is never used/);
    expect(stdout).not.toMatch(/entries=/);
  }, LONG);

  describe('TEST-F12-09: ไม่แตะข้อมูลที่ไม่ใช่ perf_', () => {
    const app = createApp();

    async function cleanupOwn() {
      await pool.query(
        "DELETE FROM session WHERE sess->'user'->>'username' IN ('perfx1', 'f12_keep_user')"
      );
      await pool.query("DELETE FROM users WHERE username IN ('perfx1', 'f12_keep_user')");
    }

    beforeAll(cleanupOwn);
    afterAll(cleanupOwn);

    test('perfx1 และ session ของผู้ใช้อื่นยังอยู่หลังรัน', async () => {
      await createUser('perfx1', 'participant');
      await createUser('f12_keep_user', 'participant');
      await loginAs(app, 'f12_keep_user');

      const { code } = await runScript({
        PERF_REQUESTS: '5', PERF_WARMUP: '1', PERF_P95_MS: '10000',
      });
      expect(code).toBe(0);

      const users = await pool.query(
        "SELECT username FROM users WHERE username IN ('perfx1', 'f12_keep_user') ORDER BY username"
      );
      expect(users.rows.map((r) => r.username)).toEqual(['f12_keep_user', 'perfx1']);

      const sessions = await pool.query(
        "SELECT count(*) AS n FROM session WHERE sess->'user'->>'username' = 'f12_keep_user'"
      );
      expect(Number(sessions.rows[0].n)).toBe(1);
    }, LONG);
  });
});
