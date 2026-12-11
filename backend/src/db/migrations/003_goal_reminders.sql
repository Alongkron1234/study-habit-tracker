-- Migration: 003_goal_reminders.sql
-- F-15 ตารางเตือนประจำสัปดาห์ของ goal (เก็บและแสดงเท่านั้น ไม่ส่งข้อความจริง)
-- Contract: docs/sprints/sprint-3/F-15-reminders.md (S-1, S-2, S-3, S-4, S-9)
-- Requirements: FR-16, NFR-04, NFR-05
--
-- day_of_week ตาม ISO: 1 = Monday ถึง 7 = Sunday; remind_time เป็นเวลานาฬิกา Asia/Bangkok
-- ห้ามซ้ำ (goal, วัน, เวลา) ที่ชั้นฐานข้อมูล เพื่อให้ถูกต้องแม้มีคำขอพร้อมกัน (S-4)
-- goal_id ไม่ใช้ ON DELETE CASCADE ตามแนวของ schema เดิม (S-9) ผู้ลบ goal ต้องลบตารางนี้ก่อน
-- รันซ้ำได้ (IF NOT EXISTS)

CREATE TABLE IF NOT EXISTS goal_reminders (
  id          SERIAL PRIMARY KEY,
  goal_id     INTEGER     NOT NULL REFERENCES goals(id),
  day_of_week SMALLINT    NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  remind_time TIME        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_goal_reminders_slot UNIQUE (goal_id, day_of_week, remind_time)
);
