/**
 * summary-api.test.js — F-14 GET /api/goals/:id/summary
 * Contract: docs/sprints/sprint-3/F-14-summary-filter.md (v1.1) §4
 *   TEST-F14-03 ถึง 08, 09a/b/c (TEST-F14-09d อยู่ใน rbac.test.js, TEST-F14-10 ถึง 11 เป็น UI)
 * Requirements: FR-15, BR-01, BR-05, BR-08, NFR-01, NFR-06
 *
 * ทุก test setup ข้อมูลของตัวเองใน beforeEach ไม่พึ่งผลของ test อื่น
 * วันที่คำนวณจาก todayBkk()/addDays(); goal และ entry ที่วันที่ตายตัวสร้างผ่าน SQL ตรงๆ
 */
require('./helpers/test-env');

const request = require('supertest');
const pool = require('../src/db/db');
const { createApp } = require('../src/app');
const { createUser, loginAs, cleanupPrefix, todayBkk, addDays } = require('./helpers/fixtures');

const P = 'test_f14_';
let app, pmId, aId, bId, aCookie, bCookie, pmCookie, templateId, templateId2;

// goal ตาม precondition ของ contract §4: start_date = วันนี้ − 30, end_date = วันนี้ + 30
async function insertGoal(userId, overrides = {}) {
  const today = todayBkk();
  const { rows } = await pool.query(
    `INSERT INTO goals (user_id, template_id, target_minutes, start_date, end_date, status)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [
      userId,
      overrides.template_id ?? templateId,
      overrides.target_minutes ?? 3000,
      overrides.start_date ?? addDays(today, -30),
      overrides.end_date ?? addDays(today, 30),
      overrides.status ?? 'active',
    ]
  );
  return rows[0].id;
}

async function insertEntry(goalId, entryDate, minutes) {
  const { rows } = await pool.query(
    'INSERT INTO habit_entries (goal_id, entry_date, minutes) VALUES ($1, $2, $3) RETURNING id',
    [goalId, entryDate, minutes]
  );
  return rows[0].id;
}

const t = () => todayBkk();
const day = (n) => addDays(t(), n);

const getSummary = (cookie, goalId, query = '') =>
  request(app).get(`/api/goals/${goalId}/summary${query}`).set('Cookie', cookie);

const pick = (s) => ({ days_recorded: s.days_recorded, total_minutes: s.total_minutes });

const clearAll = async () => {
  await pool.query(
    'DELETE FROM habit_entries WHERE goal_id IN (SELECT id FROM goals WHERE user_id IN (SELECT id FROM users WHERE username LIKE $1))',
    [`${P}%`]
  );
  await pool.query('DELETE FROM goals WHERE user_id IN (SELECT id FROM users WHERE username LIKE $1)', [`${P}%`]);
};

beforeAll(async () => {
  app = createApp();
  await cleanupPrefix(P);
  pmId = await createUser(`${P}pm`, 'pm');
  aId = await createUser(`${P}a`, 'participant');
  bId = await createUser(`${P}b`, 'participant');
  const tpl = await pool.query(
    'INSERT INTO activity_templates (created_by, name, min_value, max_value) VALUES ($1, $2, 10, 120) RETURNING id',
    [pmId, `${P}template`]
  );
  templateId = tpl.rows[0].id;
  // ผู้ใช้คนเดียวมี goal active ได้ 1 อันต่อ template (uq_goals_active)
  const tpl2 = await pool.query(
    'INSERT INTO activity_templates (created_by, name, min_value, max_value) VALUES ($1, $2, 10, 120) RETURNING id',
    [pmId, `${P}template2`]
  );
  templateId2 = tpl2.rows[0].id;
  aCookie = await loginAs(app, `${P}a`);
  bCookie = await loginAs(app, `${P}b`);
  pmCookie = await loginAs(app, `${P}pm`);
});

beforeEach(clearAll);

afterAll(async () => {
  await cleanupPrefix(P);
  await pool.end();
});

// ═══════════════════════════════════════════════════════════════
describe('สรุปของ goal ตนเอง (AC-F14-01 ถึง AC-F14-06)', () => {
  test('TEST-F14-03: ไม่ส่ง query → 200 ช่วงเริ่มต้น, ยอดถูกต้อง และ key ตรงตาม S-11 พอดี', async () => {
    const goalId = await insertGoal(aId, { start_date: day(-10) });
    await insertEntry(goalId, day(-2), 30);
    await insertEntry(goalId, day(0), 45);

    const res = await getSummary(aCookie, goalId);

    expect(res.status).toBe(200);
    expect(Object.keys(res.body)).toEqual(['summary']);
    const s = res.body.summary;
    expect(Object.keys(s).sort()).toEqual(['days_recorded', 'from', 'status', 'to', 'total_minutes', 'weeks']);
    expect(s).toMatchObject({ from: day(-10), to: day(0), status: 'active', days_recorded: 2, total_minutes: 75 });
    expect(s.weeks.length).toBeGreaterThan(0);
    s.weeks.forEach((w) => expect(Object.keys(w).sort()).toEqual(['days_recorded', 'total_minutes', 'week_start']));
    expect(s.weeks.reduce((sum, w) => sum + w.total_minutes, 0)).toBe(75);
  });

  test('TEST-F14-04: กรองช่วง 2026-01-05 ถึง 2026-01-18 → ตรงกับตัวอย่างใน contract §2 ทุกค่า', async () => {
    const goalId = await insertGoal(aId, { start_date: '2026-01-05', end_date: '2026-03-31', status: 'ended' });
    for (const [d, m] of [['2026-01-05', 30], ['2026-01-11', 45], ['2026-01-12', 60], ['2026-01-18', 15], ['2026-01-19', 90]]) {
      await insertEntry(goalId, d, m);
    }

    const res = await getSummary(aCookie, goalId, '?from=2026-01-05&to=2026-01-18');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      summary: {
        from: '2026-01-05',
        to: '2026-01-18',
        status: 'ended',
        days_recorded: 4,
        total_minutes: 150,
        weeks: [
          { week_start: '2026-01-05', days_recorded: 2, total_minutes: 75 },
          { week_start: '2026-01-12', days_recorded: 2, total_minutes: 75 },
        ],
      },
    });
  });

  test('TEST-F14-05: status ดูจาก end_date ไม่ขึ้นกับช่วงที่กรอง (active และ ended)', async () => {
    const goalA = await insertGoal(aId, { template_id: templateId, end_date: day(0) });
    const goalB = await insertGoal(aId, {
      template_id: templateId2,
      start_date: day(-10),
      end_date: day(-1),
      status: 'ended',
    });

    const resA = await getSummary(aCookie, goalA, `?from=${day(-30)}&to=${day(-30)}`);
    const resB = await getSummary(aCookie, goalB, `?from=${day(-10)}&to=${day(-10)}`);

    expect(resA.status).toBe(200);
    expect(resA.body.summary.status).toBe('active');
    expect(resB.status).toBe(200);
    expect(resB.body.summary.status).toBe('ended');
  });

  test('TEST-F14-06: ช่วงผิด → 400 พร้อม fields ตาม S-7 ถึง S-10 และไม่มี field อื่น', async () => {
    const goalId = await insertGoal(aId);
    const cases = [
      ['?from=2026-02-30', { from: 'invalid date' }],
      [`?from=${day(0)}&to=${day(-1)}`, { to: 'before from' }],
      [`?from=${day(-366)}&to=${day(0)}`, { to: 'range too long' }],
      ['?from=x&to=y', { from: 'invalid date', to: 'invalid date' }],
    ];

    for (const [query, fields] of cases) {
      const res = await getSummary(aCookie, goalId, query);
      expect({ query, status: res.status, body: res.body }).toEqual({
        query,
        status: 400,
        body: { error: 'Bad Request', fields },
      });
    }
  });

  test('TEST-F14-07: ไม่นับ entry ของ goal อื่นของผู้ใช้คนเดียวกัน', async () => {
    const goalX = await insertGoal(aId, { template_id: templateId });
    const goalY = await insertGoal(aId, { template_id: templateId2 });
    await insertEntry(goalX, day(0), 30);
    await insertEntry(goalY, day(0), 60);
    await insertEntry(goalY, day(-1), 20);

    const res = await getSummary(aCookie, goalX);

    expect(res.status).toBe(200);
    expect(pick(res.body.summary)).toEqual({ days_recorded: 1, total_minutes: 30 });
  });
});

// ═══════════════════════════════════════════════════════════════
describe('สรุปเปลี่ยนตามการแก้/ลบ entry (AC-F14-07)', () => {
  test('TEST-F14-08: PATCH entry วันนี้เป็น 60 → {2, 90}; DELETE entry เมื่อวาน → {1, 60}', async () => {
    const goalId = await insertGoal(aId);
    const yesterdayId = await insertEntry(goalId, day(-1), 30);
    const todayId = await insertEntry(goalId, day(0), 45);

    const patch = await request(app)
      .patch(`/api/goals/${goalId}/entries/${todayId}`)
      .set('Cookie', aCookie)
      .send({ minutes: 60 });
    expect(patch.status).toBe(200);
    const afterPatch = await getSummary(aCookie, goalId);
    expect(afterPatch.status).toBe(200);
    expect(pick(afterPatch.body.summary)).toEqual({ days_recorded: 2, total_minutes: 90 });

    const del = await request(app).delete(`/api/goals/${goalId}/entries/${yesterdayId}`).set('Cookie', aCookie);
    expect(del.status).toBe(204);
    const afterDelete = await getSummary(aCookie, goalId);
    expect(afterDelete.status).toBe(200);
    expect(pick(afterDelete.body.summary)).toEqual({ days_recorded: 1, total_minutes: 60 });
  });
});

// ═══════════════════════════════════════════════════════════════
describe('สิทธิ์และ error (AC-F14-08)', () => {
  test('TEST-F14-09a: PM → 403 { error: "Forbidden" }', async () => {
    const goalId = await insertGoal(aId);

    const res = await getSummary(pmCookie, goalId);

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: 'Forbidden' });
  });

  test('TEST-F14-09b: Participant B เรียก goal ของ A → 404 ทั้งแบบไม่มี query และ query ผิด', async () => {
    const goalId = await insertGoal(aId);
    await insertEntry(goalId, day(0), 30);

    for (const query of ['', '?from=x']) {
      const res = await getSummary(bCookie, goalId, query);
      expect({ query, status: res.status, body: res.body }).toEqual({
        query,
        status: 404,
        body: { error: 'Not Found' },
      });
    }
  });

  test.each(['abc', '0', '-1', '999999999', '1234567890'])(
    'TEST-F14-09c: :id = %s → 404 ไม่ใช่ 500',
    async (id) => {
      const res = await getSummary(aCookie, id);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Not Found' });
    }
  );
});
