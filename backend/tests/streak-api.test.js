/**
 * streak-api.test.js — F-13 GET /api/goals/:id/streak
 * Contract: docs/sprints/sprint-3/F-13-streak.md (v1.1) §4
 *   TEST-F13-02, 03, 04, 05, 06, 07, 08a/b, 09a/b/c
 *   (TEST-F13-09d อยู่ใน rbac.test.js, TEST-F13-10a ถึง 11 เป็น UI)
 * Requirements: FR-14, BR-01, BR-05, BR-08, NFR-01, NFR-06
 *
 * ทุก test setup ข้อมูลของตัวเองใน beforeEach ไม่พึ่งผลของ test อื่น
 * วันที่คำนวณจาก todayBkk()/addDays() ไม่ hard-code; goal และ entry เก่าสร้างผ่าน SQL ตรงๆ
 */
require('./helpers/test-env');

const request = require('supertest');
const pool = require('../src/db/db');
const { createApp } = require('../src/app');
const { createUser, loginAs, cleanupPrefix, todayBkk, addDays } = require('./helpers/fixtures');

const P = 'test_f13_';
let app, pmId, aId, bId, aCookie, bCookie, pmCookie, templateId, templateId2;

// goal active ตาม precondition ของ contract §4: start_date = วันนี้ − 30, end_date = วันนี้ + 30
async function insertGoal(userId, overrides = {}) {
  const today = todayBkk();
  const { rows } = await pool.query(
    `INSERT INTO goals (user_id, template_id, target_minutes, start_date, end_date, status)
     VALUES ($1, $2, $3, $4, $5, 'active') RETURNING id`,
    [
      userId,
      overrides.template_id ?? templateId,
      overrides.target_minutes ?? 3000,
      overrides.start_date ?? addDays(today, -30),
      overrides.end_date ?? addDays(today, 30),
    ]
  );
  return rows[0].id;
}

async function insertEntry(goalId, entryDate, minutes = 30) {
  const { rows } = await pool.query(
    'INSERT INTO habit_entries (goal_id, entry_date, minutes) VALUES ($1, $2, $3) RETURNING id',
    [goalId, entryDate, minutes]
  );
  return rows[0].id;
}

const t = () => todayBkk();
const day = (n) => addDays(t(), n);
const insertDays = async (goalId, offsets) => {
  for (const n of offsets) await insertEntry(goalId, day(n));
};

const getStreak = (cookie, goalId) =>
  request(app).get(`/api/goals/${goalId}/streak`).set('Cookie', cookie);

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
describe('streak ของ goal ตนเอง (AC-F13-01 ถึง AC-F13-05)', () => {
  test('TEST-F13-02: 200 และ body เป็น { streak: { current_days, longest_days } } เป็นตัวเลขล้วน', async () => {
    const goalId = await insertGoal(aId);
    await insertDays(goalId, [-1, 0]);

    const res = await getStreak(aCookie, goalId);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ streak: { current_days: 2, longest_days: 2 } });
    expect(typeof res.body.streak.current_days).toBe('number');
    expect(typeof res.body.streak.longest_days).toBe('number');
  });

  test('TEST-F13-03: ช่วงเก่า 4 วัน + ช่วงล่าสุด 2 วัน → current 2, longest 4', async () => {
    const goalId = await insertGoal(aId);
    await insertDays(goalId, [-12, -11, -10, -9, -2, -1]);

    const res = await getStreak(aCookie, goalId);

    expect(res.status).toBe(200);
    expect(res.body.streak).toEqual({ current_days: 2, longest_days: 4 });
  });

  test('TEST-F13-04: ไม่มี entry วันนี้และเมื่อวาน → current 0, longest 2', async () => {
    const goalId = await insertGoal(aId);
    await insertDays(goalId, [-3, -2]);

    const res = await getStreak(aCookie, goalId);

    expect(res.status).toBe(200);
    expect(res.body.streak).toEqual({ current_days: 0, longest_days: 2 });
  });

  test('TEST-F13-05: goal ไม่มี entry → 0 และ 0', async () => {
    const goalId = await insertGoal(aId);

    const res = await getStreak(aCookie, goalId);

    expect(res.status).toBe(200);
    expect(res.body.streak).toEqual({ current_days: 0, longest_days: 0 });
  });

  test('TEST-F13-06: goal จบแล้ว (end_date = วันนี้ − 1) → current 0, longest 3', async () => {
    const goalId = await insertGoal(aId, { end_date: day(-1) });
    await insertDays(goalId, [-3, -2, -1]);

    const res = await getStreak(aCookie, goalId);

    expect(res.status).toBe(200);
    expect(res.body.streak).toEqual({ current_days: 0, longest_days: 3 });
  });

  test('TEST-F13-07: ไม่นับ entry ของ goal อื่นของผู้ใช้คนเดียวกัน', async () => {
    const goalX = await insertGoal(aId, { template_id: templateId });
    const goalY = await insertGoal(aId, { template_id: templateId2 });
    await insertDays(goalX, [-1, 0]);
    await insertDays(goalY, [-4, -3, -2]);

    const res = await getStreak(aCookie, goalX);

    expect(res.status).toBe(200);
    expect(res.body.streak).toEqual({ current_days: 2, longest_days: 2 });
  });
});

// ═══════════════════════════════════════════════════════════════
describe('streak เปลี่ยนตามการบันทึก/แก้/ลบ entry (AC-F13-06)', () => {
  test('TEST-F13-08a: บันทึก entry วันนี้ผ่าน API แล้ว streak เพิ่มเป็น 3', async () => {
    const goalId = await insertGoal(aId);
    await insertDays(goalId, [-2, -1]);

    const post = await request(app)
      .post(`/api/goals/${goalId}/entries`)
      .set('Cookie', aCookie)
      .send({ entry_date: t(), minutes: 30 });
    expect(post.status).toBe(201);

    const res = await getStreak(aCookie, goalId);
    expect(res.status).toBe(200);
    expect(res.body.streak).toEqual({ current_days: 3, longest_days: 3 });
  });

  test('TEST-F13-08b: แก้ minutes ไม่เปลี่ยน streak; ลบ entry กลางช่วงทำให้ช่วงแยก', async () => {
    const goalId = await insertGoal(aId);
    await insertEntry(goalId, day(-2));
    const middleId = await insertEntry(goalId, day(-1));
    await insertEntry(goalId, day(0));

    const patch = await request(app)
      .patch(`/api/goals/${goalId}/entries/${middleId}`)
      .set('Cookie', aCookie)
      .send({ minutes: 45 });
    expect(patch.status).toBe(200);
    const afterPatch = await getStreak(aCookie, goalId);
    expect(afterPatch.body.streak).toEqual({ current_days: 3, longest_days: 3 });

    const del = await request(app)
      .delete(`/api/goals/${goalId}/entries/${middleId}`)
      .set('Cookie', aCookie);
    expect(del.status).toBe(204); // F-11: DELETE สำเร็จตอบ 204 ไม่มี body
    const afterDelete = await getStreak(aCookie, goalId);
    expect(afterDelete.body.streak).toEqual({ current_days: 1, longest_days: 1 });
  });
});

// ═══════════════════════════════════════════════════════════════
describe('สิทธิ์และ error (AC-F13-07)', () => {
  test('TEST-F13-09a: PM → 403 { error: "Forbidden" }', async () => {
    const goalId = await insertGoal(aId);

    const res = await getStreak(pmCookie, goalId);

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: 'Forbidden' });
  });

  test('TEST-F13-09b: Participant B เรียก goal ของ A → 404 { error: "Not Found" }', async () => {
    const goalId = await insertGoal(aId);
    await insertDays(goalId, [-1, 0]);

    const res = await getStreak(bCookie, goalId);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not Found' });
    expect(JSON.stringify(res.body)).not.toMatch(/streak|current_days|longest_days/);
  });

  test.each(['abc', '0', '-1', '999999999', '1234567890'])(
    'TEST-F13-09c: :id = %s → 404 ไม่ใช่ 500',
    async (id) => {
      const res = await getStreak(aCookie, id);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Not Found' });
    }
  );
});
