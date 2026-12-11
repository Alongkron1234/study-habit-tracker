/**
 * reminders.test.js — F-15 ตารางเตือนประจำสัปดาห์ของ goal
 * Contract: docs/sprints/sprint-3/F-15-reminders.md (v1.0) §4
 *   TEST-F15-02 ถึง 11 (TEST-F15-01 อยู่ใน validate.test.js, TEST-F15-09d อยู่ใน rbac.test.js,
 *   TEST-F15-12 เป็น UI, TEST-F15-13 เป็น manual demo)
 * Requirements: FR-16, BR-05, BR-08, NFR-01, NFR-04, NFR-05, NFR-06
 *
 * ทุก test setup ข้อมูลของตัวเองใน beforeEach ไม่พึ่งผลของ test อื่น
 * goal และช่องเตือนเดิมสร้างผ่าน SQL ตรงๆ; วันที่คำนวณจาก todayBkk()/addDays()
 */
require('./helpers/test-env');

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const pool = require('../src/db/db');
const { createApp } = require('../src/app');
const { createUser, loginAs, cleanupPrefix, todayBkk, addDays } = require('./helpers/fixtures');

const P = 'test_f15_';
let app, pmId, aId, bId, aCookie, bCookie, pmCookie, templateId, templateId2;

const day = (n) => addDays(todayBkk(), n);

// goal ตาม precondition ของ contract §4: start_date = วันนี้ − 30, end_date = วันนี้ + 30
async function insertGoal(userId, overrides = {}) {
  const { rows } = await pool.query(
    `INSERT INTO goals (user_id, template_id, target_minutes, start_date, end_date, status)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [
      userId,
      overrides.template_id ?? templateId,
      overrides.target_minutes ?? 3000,
      overrides.start_date ?? day(-30),
      overrides.end_date ?? day(30),
      overrides.status ?? 'active',
    ]
  );
  return rows[0].id;
}

// goal ที่จบแล้ว: end_date = วันนี้ − 1 (BR-05)
const insertEndedGoal = (userId, overrides = {}) =>
  insertGoal(userId, { end_date: day(-1), status: 'ended', ...overrides });

async function insertReminder(goalId, dayOfWeek, time) {
  const { rows } = await pool.query(
    'INSERT INTO goal_reminders (goal_id, day_of_week, remind_time) VALUES ($1, $2, $3) RETURNING id',
    [goalId, dayOfWeek, time]
  );
  return rows[0].id;
}

// แถวในฐานข้อมูลของ goal เรียงตามวันแล้วเวลา: [[day_of_week, "HH:MM"], ...]
async function dbSlots(goalId) {
  const { rows } = await pool.query(
    `SELECT day_of_week, to_char(remind_time, 'HH24:MI') AS time
     FROM goal_reminders WHERE goal_id = $1 ORDER BY day_of_week, remind_time`,
    [goalId]
  );
  return rows.map((r) => [r.day_of_week, r.time]);
}

async function reminderExists(id) {
  const { rows } = await pool.query('SELECT 1 FROM goal_reminders WHERE id = $1', [id]);
  return rows.length === 1;
}

const url = (goalId) => `/api/goals/${goalId}/reminders`;
const getR = (cookie, goalId) => request(app).get(url(goalId)).set('Cookie', cookie);
const postR = (cookie, goalId, body) => request(app).post(url(goalId)).set('Cookie', cookie).send(body);
const delR = (cookie, goalId, rid) => request(app).delete(`${url(goalId)}/${rid}`).set('Cookie', cookie);

const slotsOf = (res) => res.body.reminders.map((r) => [r.day_of_week, r.time]);

// ล้างเฉพาะข้อมูลของผู้ใช้ prefix นี้ (goal_reminders ก่อน goals เพราะ FK ไม่มี cascade, S-9)
const clearAll = async () => {
  const goalsOfPrefix = 'SELECT id FROM goals WHERE user_id IN (SELECT id FROM users WHERE username LIKE $1)';
  await pool.query(`DELETE FROM goal_reminders WHERE goal_id IN (${goalsOfPrefix})`, [`${P}%`]);
  await pool.query(`DELETE FROM habit_entries WHERE goal_id IN (${goalsOfPrefix})`, [`${P}%`]);
  await pool.query('DELETE FROM goals WHERE user_id IN (SELECT id FROM users WHERE username LIKE $1)', [`${P}%`]);
};

// ═══════════════════════════════════════════════════════════════
describe('F-15 API (ต้องมีฐานข้อมูลทดสอบที่รัน migration แล้ว)', () => {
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
    // ผู้ใช้คนเดียวมี goal active ได้ 1 อันต่อ template (uq_goals_active) จึงต้องมี template ที่สอง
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
  });

  // ─────────────────────────────────────────────────────────────
  describe('เพิ่มและอ่านตารางเตือน (AC-F15-01, AC-F15-02)', () => {
    test('TEST-F15-02: POST (1, 08:00) → 201 { reminder: { id, day_of_week, time } } พอดี และมี 1 แถวใน DB', async () => {
      const goalId = await insertGoal(aId);

      const res = await postR(aCookie, goalId, { day_of_week: 1, time: '08:00' });

      expect(res.status).toBe(201);
      expect(res.body).toEqual({ reminder: { id: expect.any(Number), day_of_week: 1, time: '08:00' } });
      expect(await dbSlots(goalId)).toEqual([[1, '08:00']]);
      expect(await reminderExists(res.body.reminder.id)).toBe(true);
    });

    test('TEST-F15-03a: GET เรียงตามวันแล้วเวลา, time เป็น HH:MM ไม่มีวินาที, key เฉพาะ id/day_of_week/time', async () => {
      const goalId = await insertGoal(aId);
      await insertReminder(goalId, 6, '09:00');
      await insertReminder(goalId, 1, '20:30');
      await insertReminder(goalId, 1, '08:00');

      const res = await getR(aCookie, goalId);

      expect(res.status).toBe(200);
      expect(Object.keys(res.body)).toEqual(['reminders']);
      expect(slotsOf(res)).toEqual([
        [1, '08:00'],
        [1, '20:30'],
        [6, '09:00'],
      ]);
      res.body.reminders.forEach((r) => {
        expect(Object.keys(r).sort()).toEqual(['day_of_week', 'id', 'time']);
        expect(r.time).toMatch(/^\d{2}:\d{2}$/);
        expect(typeof r.day_of_week).toBe('number');
      });
    });

    test('TEST-F15-03b: goal ที่ยังไม่มีช่อง → 200 { reminders: [] }', async () => {
      const goalId = await insertGoal(aId);

      const res = await getR(aCookie, goalId);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ reminders: [] });
    });

    test('TEST-F15-03c: ไม่รวมช่องของ goal อื่นของผู้ใช้คนเดียวกัน', async () => {
      const goalX = await insertGoal(aId);
      const goalY = await insertGoal(aId, { template_id: templateId2 });
      const rX = await insertReminder(goalX, 2, '07:00');
      await insertReminder(goalY, 3, '07:00');
      await insertReminder(goalY, 4, '07:00');

      const res = await getR(aCookie, goalX);

      expect(res.status).toBe(200);
      expect(res.body.reminders).toEqual([{ id: rX, day_of_week: 2, time: '07:00' }]);
    });
  });

  // ─────────────────────────────────────────────────────────────
  describe('ข้อมูลผิด (AC-F15-03)', () => {
    test('TEST-F15-04a: day_of_week = 0 → 400 fields.day_of_week และไม่มีแถวใน DB', async () => {
      const goalId = await insertGoal(aId);

      const res = await postR(aCookie, goalId, { day_of_week: 0, time: '08:00' });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Bad Request', fields: { day_of_week: 'integer 1 to 7 required' } });
      expect(await dbSlots(goalId)).toEqual([]);
    });

    test('TEST-F15-04b: time = "24:00" → 400 fields.time และไม่มีแถวใน DB', async () => {
      const goalId = await insertGoal(aId);

      const res = await postR(aCookie, goalId, { day_of_week: 1, time: '24:00' });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Bad Request', fields: { time: 'HH:MM (24-hour) required' } });
      expect(await dbSlots(goalId)).toEqual([]);
    });

    test('TEST-F15-04c: ส่ง goal_id → not allowed; body ว่าง → รายงานทั้งสอง field; ไม่มีแถวถูกสร้าง', async () => {
      const goalId = await insertGoal(aId);

      const extra = await postR(aCookie, goalId, { day_of_week: 1, time: '08:00', goal_id: 999 });
      const empty = await postR(aCookie, goalId, {});

      expect(extra.status).toBe(400);
      expect(extra.body).toEqual({ error: 'Bad Request', fields: { goal_id: 'not allowed' } });
      expect(empty.status).toBe(400);
      expect(empty.body).toEqual({
        error: 'Bad Request',
        fields: { day_of_week: 'integer 1 to 7 required', time: 'HH:MM (24-hour) required' },
      });
      expect(await dbSlots(goalId)).toEqual([]);
      expect(await dbSlots(999)).toEqual([]);
    });
  });

  // ─────────────────────────────────────────────────────────────
  describe('ห้ามซ้ำ (AC-F15-04, AC-F15-05)', () => {
    test('TEST-F15-05a: POST ช่องเดิมซ้ำ → 409 { error: "Conflict" } และยังมี 1 แถว', async () => {
      const goalId = await insertGoal(aId);
      await insertReminder(goalId, 1, '08:00');

      const res = await postR(aCookie, goalId, { day_of_week: 1, time: '08:00' });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ error: 'Conflict' });
      expect(await dbSlots(goalId)).toEqual([[1, '08:00']]);
    });

    test('TEST-F15-05b: วันเดียวกันต่างเวลา และเวลาเดียวกันต่างวัน → 201 ทั้งคู่ รวม 3 แถว', async () => {
      const goalId = await insertGoal(aId);
      await insertReminder(goalId, 1, '08:00');

      const sameDay = await postR(aCookie, goalId, { day_of_week: 1, time: '09:00' });
      const sameTime = await postR(aCookie, goalId, { day_of_week: 2, time: '08:00' });

      expect(sameDay.status).toBe(201);
      expect(sameTime.status).toBe(201);
      expect(await dbSlots(goalId)).toEqual([
        [1, '08:00'],
        [1, '09:00'],
        [2, '08:00'],
      ]);
    });

    test('TEST-F15-05c: ค่าเดียวกันใน goal ต่างกันของผู้ใช้คนเดียว → 201 ทั้งคู่', async () => {
      const goalX = await insertGoal(aId);
      const goalY = await insertGoal(aId, { template_id: templateId2 });

      const resX = await postR(aCookie, goalX, { day_of_week: 1, time: '08:00' });
      const resY = await postR(aCookie, goalY, { day_of_week: 1, time: '08:00' });

      expect(resX.status).toBe(201);
      expect(resY.status).toBe(201);
      expect(await dbSlots(goalX)).toEqual([[1, '08:00']]);
      expect(await dbSlots(goalY)).toEqual([[1, '08:00']]);
    });

    test('TEST-F15-06: POST ค่าเดียวกันพร้อมกัน 5 คำขอ → 201 หนึ่งครั้ง, 409 สี่ครั้ง และมี 1 แถว', async () => {
      const goalId = await insertGoal(aId);

      const results = await Promise.all(
        Array.from({ length: 5 }, () => postR(aCookie, goalId, { day_of_week: 1, time: '08:00' }))
      );

      expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409, 409, 409]);
      expect(await dbSlots(goalId)).toEqual([[1, '08:00']]);
    });
  });

  // ─────────────────────────────────────────────────────────────
  describe('goal ที่จบแล้ว (AC-F15-06)', () => {
    test('TEST-F15-07a: GET ของ goal ที่จบแล้ว → 200 และเห็นช่องเดิม', async () => {
      const goalId = await insertEndedGoal(aId);
      const rid = await insertReminder(goalId, 1, '08:00');

      const res = await getR(aCookie, goalId);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ reminders: [{ id: rid, day_of_week: 1, time: '08:00' }] });
    });

    test('TEST-F15-07b: POST ที่ถูกต้องไป goal ที่จบแล้ว → 409 และ DB ไม่เปลี่ยน', async () => {
      const goalId = await insertEndedGoal(aId);
      await insertReminder(goalId, 1, '08:00');

      const res = await postR(aCookie, goalId, { day_of_week: 2, time: '10:00' });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ error: 'Conflict' });
      expect(await dbSlots(goalId)).toEqual([[1, '08:00']]);
    });

    test('TEST-F15-07c: POST ข้อมูลผิดไป goal ที่จบแล้ว → 409 ไม่ใช่ 400 (S-7)', async () => {
      const goalId = await insertEndedGoal(aId);
      await insertReminder(goalId, 1, '08:00');

      const res = await postR(aCookie, goalId, { day_of_week: 0, time: 'x' });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ error: 'Conflict' });
      expect(await dbSlots(goalId)).toEqual([[1, '08:00']]);
    });

    test('TEST-F15-07d: DELETE ช่องของ goal ที่จบแล้ว → 409 และแถวยังอยู่', async () => {
      const goalId = await insertEndedGoal(aId);
      const rid = await insertReminder(goalId, 1, '08:00');

      const res = await delR(aCookie, goalId, rid);

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ error: 'Conflict' });
      expect(await reminderExists(rid)).toBe(true);
    });

    test('TEST-F15-07e: ตัดสินจาก end_date ไม่ดู status — end_date = วันนี้ → 201; end_date = เมื่อวาน แต่ status active → 409', async () => {
      const endsToday = await insertGoal(aId, { end_date: day(0), status: 'active' });
      const endedButActive = await insertGoal(aId, { template_id: templateId2, end_date: day(-1), status: 'active' });

      const resToday = await postR(aCookie, endsToday, { day_of_week: 3, time: '18:00' });
      const resEnded = await postR(aCookie, endedButActive, { day_of_week: 3, time: '18:00' });

      expect(resToday.status).toBe(201);
      expect(resEnded.status).toBe(409);
      expect(await dbSlots(endsToday)).toEqual([[3, '18:00']]);
      expect(await dbSlots(endedButActive)).toEqual([]);
    });
  });

  // ─────────────────────────────────────────────────────────────
  describe('ลบช่องเตือน (AC-F15-07)', () => {
    test('TEST-F15-08a: DELETE ช่องของตนเอง → 204 ไม่มี body และแถวหายจาก DB', async () => {
      const goalId = await insertGoal(aId);
      const rid = await insertReminder(goalId, 1, '08:00');

      const res = await delR(aCookie, goalId, rid);

      expect(res.status).toBe(204);
      expect(res.text).toBe('');
      expect(await reminderExists(rid)).toBe(false);
    });

    test('TEST-F15-08b: DELETE ซ้ำหลังลบไปแล้ว → 404', async () => {
      const goalId = await insertGoal(aId);
      const rid = await insertReminder(goalId, 1, '08:00');
      expect((await delR(aCookie, goalId, rid)).status).toBe(204);

      const res = await delR(aCookie, goalId, rid);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Not Found' });
    });

    test('TEST-F15-08c: :reminderId ที่อยู่ใน goal อื่นของผู้ใช้เดียวกัน → 404 และไม่ลบ', async () => {
      const goalX = await insertGoal(aId);
      const goalY = await insertGoal(aId, { template_id: templateId2 });
      const r1 = await insertReminder(goalX, 1, '08:00');
      const r2 = await insertReminder(goalY, 1, '08:00');

      const res = await delR(aCookie, goalX, r2);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Not Found' });
      expect(await reminderExists(r1)).toBe(true);
      expect(await reminderExists(r2)).toBe(true);
    });

    test.each([['abc'], ['0'], ['-1'], ['999999999'], ['1234567890']])(
      'TEST-F15-08d: :reminderId = %s → 404 ไม่ใช่ 500 และไม่ลบอะไร',
      async (rid) => {
        const goalId = await insertGoal(aId);
        const existing = await insertReminder(goalId, 1, '08:00');

        const res = await delR(aCookie, goalId, rid);

        expect(res.status).toBe(404);
        expect(res.body).toEqual({ error: 'Not Found' });
        expect(await reminderExists(existing)).toBe(true);
      }
    );
  });

  // ─────────────────────────────────────────────────────────────
  describe('สิทธิ์และ error (AC-F15-08)', () => {
    test('TEST-F15-09a: PM → 403 { error: "Forbidden" } ทั้งสาม endpoint และ DB ไม่เปลี่ยน', async () => {
      const goalId = await insertGoal(aId);
      const rid = await insertReminder(goalId, 1, '08:00');

      const responses = [
        await getR(pmCookie, goalId),
        await postR(pmCookie, goalId, { day_of_week: 2, time: '09:00' }),
        await delR(pmCookie, goalId, rid),
      ];

      responses.forEach((res) => {
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ error: 'Forbidden' });
      });
      expect(await dbSlots(goalId)).toEqual([[1, '08:00']]);
    });

    test('TEST-F15-09b: Participant B เรียก goal ของ A → 404 ทั้งสาม, DB ไม่เปลี่ยน และไม่เห็นข้อมูลช่อง', async () => {
      const goalId = await insertGoal(aId);
      const rid = await insertReminder(goalId, 1, '08:00');

      const responses = [
        await getR(bCookie, goalId),
        await postR(bCookie, goalId, { day_of_week: 2, time: '09:00' }),
        await delR(bCookie, goalId, rid),
      ];

      responses.forEach((res) => {
        expect(res.status).toBe(404);
        expect(res.body).toEqual({ error: 'Not Found' });
      });
      expect(await dbSlots(goalId)).toEqual([[1, '08:00']]);
    });

    test.each([['abc'], ['0'], ['-1'], ['999999999'], ['1234567890']])(
      'TEST-F15-09c: :id = %s → 404 ทั้ง GET, POST และ DELETE',
      async (id) => {
        const responses = [
          await getR(aCookie, id),
          await postR(aCookie, id, { day_of_week: 1, time: '08:00' }),
          await delR(aCookie, id, 1),
        ];

        responses.forEach((res) => {
          expect(res.status).toBe(404);
          expect(res.body).toEqual({ error: 'Not Found' });
        });
      }
    );
  });

  // ─────────────────────────────────────────────────────────────
  describe('constraint ในฐานข้อมูล (AC-F15-01, AC-F15-04)', () => {
    test('TEST-F15-10: INSERT ตรงด้วย day_of_week 8, 0 และช่องซ้ำ ถูกฐานข้อมูลปฏิเสธ; มี uq_goal_reminders_slot', async () => {
      const goalId = await insertGoal(aId);
      await insertReminder(goalId, 1, '08:00');

      await expect(insertReminder(goalId, 8, '08:00')).rejects.toMatchObject({ code: '23514' });
      await expect(insertReminder(goalId, 0, '08:00')).rejects.toMatchObject({ code: '23514' });
      await expect(insertReminder(goalId, 1, '08:00')).rejects.toMatchObject({ code: '23505' });
      expect(await dbSlots(goalId)).toEqual([[1, '08:00']]);

      const { rows } = await pool.query(
        `SELECT contype FROM pg_constraint
         WHERE conname = 'uq_goal_reminders_slot' AND conrelid = 'goal_reminders'::regclass`
      );
      expect(rows).toEqual([{ contype: 'u' }]);
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// ไม่ใช้ฐานข้อมูล: ระบบไม่ส่งข้อความจริง (S-8)
describe('ไม่มี dependency สำหรับส่งข้อความหรือตั้งเวลา (AC-F15-09)', () => {
  const BANNED = ['nodemailer', 'web-push', 'twilio', 'node-cron', 'node-schedule', 'agenda', 'bull'];
  const DEP_KEYS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];

  test.each([['backend/package.json'], ['frontend/package.json']])(
    'TEST-F15-11: %s ไม่มี nodemailer, web-push, twilio, node-cron, node-schedule, agenda, bull',
    (file) => {
      const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../..', file), 'utf8'));
      const names = DEP_KEYS.flatMap((k) => Object.keys(pkg[k] || {}));
      expect(names.length).toBeGreaterThan(0);
      expect(names.filter((n) => BANNED.includes(n))).toEqual([]);
    }
  );
});

afterAll(async () => {
  await pool.end();
});
