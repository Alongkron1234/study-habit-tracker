/**
 * entry-accumulate.test.js — Lab 7 change request #60: BR-01 บันทึกซ้ำวันเดียวกันสะสมนาที
 * Contract: docs/sprints/sprint-1/F-05-F-06-entry-progress.md (v1.1)
 *   TEST-F05-02c, 08a, 08b, 08c, 08d, 08e
 * Requirements: FR-08, BR-01, BR-02, BR-05, BR-06, BR-08, NFR-05
 */
require('./helpers/test-env');

const request = require('supertest');
const pool = require('../src/db/db');
const { createApp } = require('../src/app');
const { createUser, loginAs, cleanupPrefix, todayBkk, addDays } = require('./helpers/fixtures');

const P = 'test_accum_';
const OVER_CAP = 'daily total exceeds template max';
let app, pmId, aId, bId, aCookie, bCookie, templateId;

async function insertGoal(userId, overrides = {}) {
  const today = todayBkk();
  const { rows } = await pool.query(
    `INSERT INTO goals (user_id, template_id, target_minutes, start_date, end_date, status)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [
      userId,
      templateId,
      overrides.target_minutes ?? 600,
      overrides.start_date ?? today,
      overrides.end_date ?? addDays(today, 29),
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

const minutesOf = async (goalId) => {
  const { rows } = await pool.query('SELECT minutes FROM habit_entries WHERE goal_id = $1', [goalId]);
  return rows.map((r) => r.minutes);
};

const postEntry = (cookie, goalId, body) =>
  request(app).post(`/api/goals/${goalId}/entries`).set('Cookie', cookie).send(body);
const get = (cookie, path) => request(app).get(path).set('Cookie', cookie);

beforeAll(async () => {
  app = createApp();
  await cleanupPrefix(P);
  pmId = await createUser(`${P}pm`, 'pm');
  aId = await createUser(`${P}a`, 'participant');
  bId = await createUser(`${P}b`, 'participant');
  // template min=10, max=120 (เพดานรายวันคือ 120)
  const { rows } = await pool.query(
    'INSERT INTO activity_templates (created_by, name, min_value, max_value) VALUES ($1, $2, 10, 120) RETURNING id',
    [pmId, `${P}template`]
  );
  templateId = rows[0].id;
  aCookie = await loginAs(app, `${P}a`);
  bCookie = await loginAs(app, `${P}b`);
});

beforeEach(async () => {
  await pool.query(
    'DELETE FROM habit_entries WHERE goal_id IN (SELECT id FROM goals WHERE user_id IN (SELECT id FROM users WHERE username LIKE $1))',
    [`${P}%`]
  );
  await pool.query('DELETE FROM goals WHERE user_id IN (SELECT id FROM users WHERE username LIKE $1)', [`${P}%`]);
});

afterAll(async () => {
  await cleanupPrefix(P);
  await pool.end();
});

// ═══════════════════════════════════════════════════════════════
describe('สะสมนาทีในวันเดียวกัน (AC-F05-02)', () => {
  test('TEST-F05-02c: ครั้งแรก 201 minutes 30; ครั้งที่สองวันเดิม 10 → 200 id เดียวกัน minutes 40', async () => {
    const today = todayBkk();
    const goalId = await insertGoal(aId);

    const first = await postEntry(aCookie, goalId, { entry_date: today, minutes: 30 });
    expect(first.status).toBe(201);
    expect(first.body.entry).toMatchObject({ entry_date: today, minutes: 30 });

    const second = await postEntry(aCookie, goalId, { entry_date: today, minutes: 10 });
    expect(second.status).toBe(200);
    expect(second.body).toEqual({ entry: { id: first.body.entry.id, entry_date: today, minutes: 40 } });
    expect(await minutesOf(goalId)).toEqual([40]);
  });
});

// ═══════════════════════════════════════════════════════════════
describe('เพดานรายวัน = max_value ของแม่แบบ (AC-F05-07)', () => {
  test('TEST-F05-08a: มี 100 แล้วบันทึก 20 → ยอด 120 เท่าเพดานพอดี → 200', async () => {
    const today = todayBkk();
    const goalId = await insertGoal(aId);
    await insertEntry(goalId, today, 100);

    const res = await postEntry(aCookie, goalId, { entry_date: today, minutes: 20 });

    expect(res.status).toBe(200);
    expect(res.body.entry.minutes).toBe(120);
    expect(await minutesOf(goalId)).toEqual([120]);
  });

  test('TEST-F05-08b: มี 100 แล้วบันทึก 21 → ยอด 121 เกินเพดาน → 400 fields.minutes; DB ยังเป็น 100', async () => {
    const today = todayBkk();
    const goalId = await insertGoal(aId);
    await insertEntry(goalId, today, 100);

    const res = await postEntry(aCookie, goalId, { entry_date: today, minutes: 21 });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Bad Request', fields: { minutes: OVER_CAP } });
    expect(await minutesOf(goalId)).toEqual([100]);
  });
});

// ═══════════════════════════════════════════════════════════════
describe('ส่งพร้อมกันจนเกินเพดาน (AC-F05-08, NFR-05)', () => {
  test('TEST-F05-08c: 5 request พร้อมกัน minutes 40 → สำเร็จ 3 (201 หนึ่ง 200 สอง), 400 สอง; DB มี 1 แถวค่า 120; ไม่มี 500', async () => {
    const today = todayBkk();
    const goalId = await insertGoal(aId);

    const results = await Promise.all(
      Array.from({ length: 5 }, () => postEntry(aCookie, goalId, { entry_date: today, minutes: 40 }))
    );

    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 500).length).toBe(0);
    expect(statuses.filter((s) => s === 201).length).toBe(1);
    expect(statuses.filter((s) => s === 200).length).toBe(2);
    expect(statuses.filter((s) => s === 400).length).toBe(2);
    results
      .filter((r) => r.status === 400)
      .forEach((r) => expect(r.body).toEqual({ error: 'Bad Request', fields: { minutes: OVER_CAP } }));
    expect(await minutesOf(goalId)).toEqual([120]);
  });
});

// ═══════════════════════════════════════════════════════════════
describe('พฤติกรรมที่ต้องคงเดิมหลังสะสม (AC-F05-09)', () => {
  test('TEST-F05-08d: บันทึก 30 แล้ว 20 → progress 50/200 = 25.0%, entries 1 แถว 50, streak 1/1', async () => {
    const today = todayBkk();
    const goalId = await insertGoal(aId, { target_minutes: 200 });
    await postEntry(aCookie, goalId, { entry_date: today, minutes: 30 });
    await postEntry(aCookie, goalId, { entry_date: today, minutes: 20 });

    const progress = await get(aCookie, `/api/goals/${goalId}/progress`);
    expect(progress.status).toBe(200);
    expect(progress.body.progress).toEqual({ total_minutes: 50, target_minutes: 200, percent: 25.0 });

    const list = await get(aCookie, `/api/goals/${goalId}/entries`);
    expect(list.status).toBe(200);
    expect(list.body.entries).toHaveLength(1);
    expect(list.body.entries[0]).toMatchObject({ entry_date: today, minutes: 50 });

    const streak = await get(aCookie, `/api/goals/${goalId}/streak`);
    expect(streak.status).toBe(200);
    expect(streak.body.streak).toEqual({ current_days: 1, longest_days: 1 });
  });

  test('TEST-F05-08e: B บวกเข้า goal ของ A → 404 ยอดของ A ไม่เปลี่ยน; goal ended ที่มี entry วันนั้นแล้ว → 409', async () => {
    const today = todayBkk();
    const goalA = await insertGoal(aId);
    await insertEntry(goalA, today, 30);

    const cross = await postEntry(bCookie, goalA, { entry_date: today, minutes: 20 });
    expect(cross.status).toBe(404);
    expect(await minutesOf(goalA)).toEqual([30]);

    const yesterday = addDays(today, -1);
    // status 'ended' เพื่อไม่ชน uq_goals_active (goalA ยัง active ในแม่แบบเดียวกัน)
    const ended = await insertGoal(aId, { start_date: addDays(today, -10), end_date: yesterday, status: 'ended' });
    await insertEntry(ended, yesterday, 30);
    const res = await postEntry(aCookie, ended, { entry_date: yesterday, minutes: 20 });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'Conflict' });
    expect(await minutesOf(ended)).toEqual([30]);
  });
});
