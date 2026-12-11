/**
 * reminders.js — F-15 ตารางเตือนประจำสัปดาห์ของ goal (เก็บและแสดงเท่านั้น ไม่ส่งข้อความจริง, S-8)
 * Contract: docs/sprints/sprint-3/F-15-reminders.md
 * Requirements: FR-16, BR-05, BR-08, NFR-01, NFR-04, NFR-05, NFR-06
 *
 * Mount ที่ /api/goals (S-14) → /:id/reminders และ /:id/reminders/:reminderId
 * ลำดับตรวจ (S-7): 401 → 403 → 404 → 409 (goal จบแล้ว) → 400 → 409 (ซ้ำ)
 */
const express = require('express');
const pool = require('../db/db');
const { requireAuth, requireRole, ownedBy } = require('../middleware/auth');
const { validateReminder } = require('../lib/validate');
const { todayBangkok } = require('../lib/dates');

const router = express.Router();

// id ที่ไม่ใช่จำนวนเต็มบวก → null → ownedBy ตอบ 404 (แบบเดียวกับ entries.js)
const goalOwner = async (req) => {
  if (!/^\d{1,9}$/.test(req.params.id)) return null;
  const { rows } = await pool.query('SELECT user_id FROM goals WHERE id = $1', [Number(req.params.id)]);
  return rows[0] ? rows[0].user_id : null;
};

const guard = [requireAuth, requireRole('participant'), ownedBy(goalOwner)];

// S-10: ส่งออกเฉพาะ id, day_of_week, time ("HH:MM" ไม่มีวินาที)
const REMINDER_COLUMNS = "id, day_of_week, to_char(remind_time, 'HH24:MI') AS time";

// S-6: goal จบแล้วเมื่อ end_date < วันนี้ (ไม่ดูคอลัมน์ status)
const hasEnded = (endDate) => endDate < todayBangkok();

// ── GET /api/goals/:id/reminders — ตารางเตือนของ goal (S-9: เรียงตามวันแล้วเวลา) ──
router.get('/:id/reminders', ...guard, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${REMINDER_COLUMNS} FROM goal_reminders
       WHERE goal_id = $1
       ORDER BY day_of_week, remind_time`,
      [Number(req.params.id)]
    );
    return res.json({ reminders: rows });
  } catch (err) {
    return next(err);
  }
});

// ── POST /api/goals/:id/reminders — เพิ่มช่องเตือน ──────────────────────
router.post('/:id/reminders', ...guard, async (req, res, next) => {
  try {
    const goalId = Number(req.params.id);
    const { rows: goalRows } = await pool.query('SELECT end_date FROM goals WHERE id = $1', [goalId]);
    if (hasEnded(goalRows[0].end_date)) return res.status(409).json({ error: 'Conflict' });

    const v = validateReminder(req.body);
    if (!v.ok) return res.status(400).json({ error: 'Bad Request', fields: v.fields });

    // S-4: กันซ้ำด้วย uq_goal_reminders_slot (ถูกต้องแม้มีคำขอพร้อมกัน, NFR-05)
    try {
      const { rows } = await pool.query(
        `INSERT INTO goal_reminders (goal_id, day_of_week, remind_time)
         VALUES ($1, $2, $3)
         RETURNING ${REMINDER_COLUMNS}`,
        [goalId, req.body.day_of_week, req.body.time]
      );
      return res.status(201).json({ reminder: rows[0] });
    } catch (err) {
      if (err.code === '23505') return res.status(409).json({ error: 'Conflict' });
      throw err;
    }
  } catch (err) {
    return next(err);
  }
});

// ── DELETE /api/goals/:id/reminders/:reminderId — ลบช่องเตือน (S-5: ไม่มี PATCH) ──
router.delete('/:id/reminders/:reminderId', ...guard, async (req, res, next) => {
  try {
    // S-11: reminderId ไม่ใช่จำนวนเต็มบวก / ไม่มี / อยู่ใน goal อื่นของ URL → 404
    if (!/^\d{1,9}$/.test(req.params.reminderId) || Number(req.params.reminderId) < 1) {
      return res.status(404).json({ error: 'Not Found' });
    }
    const { rows } = await pool.query(
      `SELECT r.id, g.end_date
       FROM goal_reminders r
       JOIN goals g ON g.id = r.goal_id
       WHERE r.id = $1 AND r.goal_id = $2`,
      [Number(req.params.reminderId), Number(req.params.id)]
    );
    const reminder = rows[0];
    if (!reminder) return res.status(404).json({ error: 'Not Found' });
    if (hasEnded(reminder.end_date)) return res.status(409).json({ error: 'Conflict' });

    await pool.query('DELETE FROM goal_reminders WHERE id = $1', [reminder.id]);
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
