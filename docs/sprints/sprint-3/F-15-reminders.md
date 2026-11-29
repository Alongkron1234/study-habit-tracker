# Contract: F-15 ตารางเตือน (Reminder Schedule)

**Sprint:** 3 | **Issue:** (ยังไม่สร้าง) | **Branch:** `feature/f15-reminders` (contract); งาน implement ใช้ `feature/f15-reminders-impl`
**อ้างอิง SRS:** FR-16, BR-05, BR-08, NFR-01, NFR-04, NFR-05, NFR-06
**เวอร์ชัน:** 1.0 | **วันที่แก้ล่าสุด:** 2026-11-29
**ผู้เขียน contract:** Alongkron1234 | **ผู้ review contract:** atiwit
**ผู้ implement:** atiwit | **ผู้ review PR:** Alongkron1234 (สลับคนเขียน/implement ตาม `plan.md` §6)

---

## 1. Feature SDS

### พฤติกรรมและ Workflow

Participant เก็บ **ตารางเตือน** ของเป้าหมายแต่ละอัน (FR-16): ชุดของช่องเวลาประจำสัปดาห์ แต่ละช่องคือ "วันในสัปดาห์ + เวลา" เช่น "Mon 08:00" ระบบ **เก็บและแสดงตารางเท่านั้น ไม่ส่งข้อความจริงในช่องทางใดเลย** (อีเมล push SMS อยู่นอกขอบเขตตาม SRS)

ใช้ middleware จาก F-02 แบบเดียวกับ `GET /api/goals/:id/progress`: `requireAuth` → `requireRole('participant')` → `ownedBy(goalOwner)`

Workflow ฝั่ง UI (ดู §2 UI):
1. Participant เปิดหน้ารายละเอียด goal ของตนเอง เห็นการ์ด "Reminders" ที่แสดงรายการช่องเวลาเรียงตามวันและเวลา
2. เลือกวันและเวลา กด "Add reminder" รายการใหม่ปรากฏในรายการ
3. กด "Remove" ที่รายการเพื่อลบ
4. goal ที่จบแล้วแสดงรายการได้อย่างเดียว ไม่มีฟอร์มเพิ่มและไม่มีปุ่มลบ

### กฎและการตัดสินใจ (ขอให้ reviewer ยืนยัน)

| # | การตัดสินใจ | เหตุผล |
|---|---|---|
| S-1 | **ช่องเตือนเป็นแบบประจำสัปดาห์** (วันในสัปดาห์ + เวลา) ไม่ใช่วันที่เฉพาะเจาะจง และผูกกับ goal (`goal_id`) | FR-16 ระบุ "วันและเวลา" ของเป้าหมาย; goal ยาวได้ถึง 365 วัน (BR-04) การเก็บเป็นรายวันที่จะมีหลายร้อยแถวต่อ goal; ถ้าต้องการวันที่เฉพาะเจาะจงให้เปลี่ยนที่ข้อนี้ก่อนเริ่ม implement |
| S-2 | `day_of_week` เป็น **จำนวนเต็ม JSON 1 ถึง 7** ตาม ISO (1 = Monday ถึง 7 = Sunday) สตริงอย่าง `"1"` หรือทศนิยมไม่รับ | กำกวมน้อยที่สุดและเทสต์ขอบเขต (0, 1, 7, 8) ได้ตรงๆ |
| S-3 | `time` เป็นสตริง **`HH:MM` แบบ 24 ชั่วโมง** (`00:00` ถึง `23:59`, ต้องมี 0 นำหน้า, ไม่มีวินาที, ไม่มีเขตเวลา) ตีความเป็นเวลานาฬิกาตามเขตเวลา Asia/Bangkok เหมือนวันที่ใน F-05 | ไม่ต้องแปลงเขตเวลาเพราะระบบไม่ส่งจริง; รูปแบบตายตัวทำให้ validate ด้วย regex เดียว |
| S-4 | **ห้ามซ้ำ** `(goal, day_of_week, time)` ซ้ำ → **409**; ส่ง POST พร้อมกันหลายคำขอด้วยค่าเดียวกัน เหลือ 1 แถว (ใช้ unique constraint ในฐานข้อมูล แบบเดียวกับ BR-01/NFR-05); ไม่จำกัดจำนวนช่องต่อ goal นอกจากกฎไม่ซ้ำ | กันซ้ำที่ชั้นฐานข้อมูลเพื่อให้ถูกต้องแม้มีคำขอพร้อมกัน; ไม่ใส่เพดานจำนวนเพื่อไม่ต้องมีกฎที่ race ได้ |
| S-5 | **ไม่มีการแก้ไขช่อง (ไม่มี PATCH)** ต้องการเปลี่ยนให้ลบแล้วเพิ่มใหม่; การลบ **ไม่ถามยืนยัน** | ช่องมีแค่ 2 ค่า แก้ด้วยลบ+เพิ่มได้ในสองคลิก; ข้อมูลไม่มีมูลค่าเทียบกับ entry ประวัติ |
| S-6 | **goal ที่จบแล้ว** (`end_date < วันนี้`, BR-05) ดูตารางได้ (GET 200) แต่ `POST` และ `DELETE` → **409** ตัดสินจาก `end_date` เทียบวันนี้ **ไม่ดูคอลัมน์ `goals.status`** | เหมือน F-10/F-11/F-13: goal ที่จบแล้วเป็นอ่านอย่างเดียว; ใช้ `todayBangkok()` |
| S-7 | **ลำดับตรวจ** 401 → 403 → 404 → 409 (goal จบแล้ว) → 400 (ข้อมูลผิด) → 409 (ซ้ำ) | แบบเดียวกับ F-10/F-11; กรณีซ้ำรู้ได้เมื่อ insert เท่านั้น |
| S-8 | **ไม่ส่งข้อความจริง** ไม่เพิ่ม dependency หรือโค้ดสำหรับอีเมล push SMS หรือตัวตั้งเวลา (cron/scheduler) และหน้าจอบอกผู้ใช้ชัดเจนว่าตารางนี้แสดงเท่านั้น | FR-16 และ SRS ส่วนนอกขอบเขต |
| S-9 | เก็บในตารางใหม่ `goal_reminders` (migration `003_goal_reminders.sql`) `goal_id` อ้าง `goals(id)` **ไม่ใช้ `ON DELETE CASCADE`** ตามแนวของ schema เดิม; `GET` เรียงตาม `day_of_week` แล้ว `time` จากน้อยไปมาก | ข้อมูลอยู่รอดหลังรีสตาร์ต (NFR-04); ลำดับคงที่ทำให้เทสต์และหน้าจอเท่ากัน |
| S-10 | response ของช่องเตือนมีเฉพาะ `id`, `day_of_week` (จำนวนเต็ม), `time` (สตริง `HH:MM` ไม่มีวินาที) **ไม่มี** `goal_id`, `created_at`, `updated_at` | NFR-06 และแนวเดียวกับ F-11 |
| S-11 | PM → **403**; Participant เรียก goal ของคนอื่น → **404**; `:id` หรือ `:reminderId` ไม่ใช่จำนวนเต็มบวก, ไม่มีอยู่, หรือช่องนั้นอยู่ใน goal อื่นของ URL → **404**; ไม่ login → **401** | BR-08, NFR-01 |
| S-12 | `POST` รับเฉพาะ `day_of_week` และ `time`; field อื่นใด → 400 `fields.<ชื่อ>` = `not allowed`; body ว่างหรือไม่ใช่ object → 400 พร้อมรายงานทั้งสอง field ที่ขาด | กัน mass-assignment (เช่น `goal_id`, `id`); รายงาน error ทุก field พร้อมกัน แบบเดียวกับ F-11 S-13 |
| S-13 | **ผลต่อโค้ดและเทสต์เดิม:** `helpers/fixtures.js` `cleanupPrefix` ต้องลบ `goal_reminders` ก่อนลบ `goals` (FK ไม่มี cascade); ฐานข้อมูลทดสอบต้องรัน `npm run migrate` ใหม่ (CI และ entrypoint ของ container รัน migrate ให้เองอยู่แล้ว) | ไม่งั้นเทสต์ของ feature นี้ล้างข้อมูลไม่ได้และเทสต์ทุกไฟล์ที่ล้าง goals เสี่ยงล้ม |
| S-14 | route อยู่ใน `backend/src/routes/reminders.js` mount ที่ `/api/goals` (ต่อจาก entries) และ validate ด้วย `validateReminder(body)` ใน `src/lib/validate.js` | แยกไฟล์เพื่อไม่ให้ `entries.js` ยาวขึ้น |
| S-15 | UI: ถ้าโหลดตารางไม่สำเร็จ หน้ายังแสดง progress และ entry ได้ตามปกติ และการ์ดแสดง "Reminders could not be loaded." | ตารางเป็นข้อมูลเสริม ไม่ควรทำให้หน้าหลักใช้ไม่ได้ (แบบเดียวกับ F-13 S-12) |

### Dependencies

F-04 (goal, `goalOwner`), F-02 (middleware, `PROTECTED_ENDPOINTS`), F-07 (migration), `src/lib/dates.js` (`todayBangkok`), หน้ารายละเอียด goal (F-06)

### นอกขอบเขต

การส่งข้อความจริงทุกช่องทาง, ตัวตั้งเวลา/scheduler, การแก้ไขช่องเตือน (PATCH), ตารางเตือนที่ผูกวันที่เฉพาะเจาะจง, เตือนที่ผูกกับแม่แบบแทน goal, การแจ้งเตือนในหน้าเว็บ (toast/badge), การเพิ่ม endpoint นี้ในสคริปต์ F-12

---

## 2. สเปก API / Data / UI

### API (JSON)

| Method + Path | สิทธิ์ | Request body | สำเร็จ | ล้มเหลว |
|---|---|---|---|---|
| `GET /api/goals/:id/reminders` | Participant (เจ้าของ goal) | – | **200** `{ "reminders": [ { "id", "day_of_week", "time" } ] }` เรียงตามวันแล้วเวลา; ไม่มี → `[]` | 401, 403, 404 |
| `POST /api/goals/:id/reminders` | Participant (เจ้าของ goal) | `{ "day_of_week": 1–7, "time": "HH:MM" }` | **201** `{ "reminder": { "id", "day_of_week", "time" } }` | 400, 401, 403, 404, 409 |
| `DELETE /api/goals/:id/reminders/:reminderId` | Participant (เจ้าของ goal) | – | **204** ไม่มี body | 401, 403, 404, 409 |

รูปแบบ body ของ error:

| Status | Body |
|---|---|
| 400 | `{ "error": "Bad Request", "fields": { "<ชื่อ field>": "<ข้อความ>" } }` |
| 401 | `{ "error": "Unauthorized" }` |
| 403 | `{ "error": "Forbidden" }` |
| 404 | `{ "error": "Not Found" }` |
| 409 | `{ "error": "Conflict" }` (ซ้ำ หรือ goal จบแล้ว) |

ข้อความใน `fields` (S-2, S-3, S-12):

| field | เงื่อนไขที่ไม่ผ่าน | ข้อความ |
|---|---|---|
| `day_of_week` | ไม่มี, ไม่ใช่จำนวนเต็ม JSON, หรือนอก 1 ถึง 7 | `integer 1 to 7 required` |
| `time` | ไม่มี, ไม่ใช่สตริง, หรือไม่ตรง `HH:MM` 00:00–23:59 | `HH:MM (24-hour) required` |
| field อื่น | ส่งมาเกิน | `not allowed` |

ไม่มี SQL, stack trace หรือข้อความของ library ใน body ทุกกรณี

ตัวอย่าง `GET` (goal มีช่อง "Mon 08:00", "Mon 20:30", "Sat 09:00"):

```json
{ "reminders": [
  { "id": 3, "day_of_week": 1, "time": "08:00" },
  { "id": 5, "day_of_week": 1, "time": "20:30" },
  { "id": 4, "day_of_week": 6, "time": "09:00" }
] }
```

### Data

migration `backend/src/db/migrations/003_goal_reminders.sql`:

```sql
CREATE TABLE IF NOT EXISTS goal_reminders (
  id          SERIAL PRIMARY KEY,
  goal_id     INTEGER     NOT NULL REFERENCES goals(id),
  day_of_week SMALLINT    NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  remind_time TIME        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_goal_reminders_slot UNIQUE (goal_id, day_of_week, remind_time)
);
```

`time` ใน API มาจาก `to_char(remind_time, 'HH24:MI')`; ใช้ `INSERT ... RETURNING` แล้วแปลงรูปแบบเดียวกัน; การซ้ำจับจาก PostgreSQL error `23505` แล้วตอบ 409 (แบบเดียวกับ F-05)

### Logic

```js
// src/lib/validate.js
// body: ค่าที่ client ส่งมา (อาจไม่ใช่ object)
// คืน { ok, fields } รายงานทุก field ที่ไม่ผ่านพร้อมกัน
function validateReminder(body) { ... }
```

ลำดับใน route `POST` (S-7): โหลด goal (`end_date`) → ถ้า `end_date < todayBangkok()` ตอบ 409 → `validateReminder` ตอบ 400 → INSERT ถ้า `23505` ตอบ 409

### UI

| ส่วน | รายละเอียด |
|---|---|
| ตำแหน่ง | การ์ด "Reminders" ใหม่ในหน้ารายละเอียด goal ของ Participant ถัดจากการ์ด Overall Progress |
| รายการ | แต่ละช่องแสดงเป็น "Mon 08:00" (ชื่อวันย่อ Mon Tue Wed Thu Fri Sat Sun) เรียงตาม API; ไม่มีช่อง → "No reminders yet." |
| ข้อความกำกับ | "Reminders are shown here only. No messages are sent." (S-8) |
| ฟอร์มเพิ่ม | ช่องเลือกวัน (`aria-label` "Reminder day", ตัวเลือก Monday ถึง Sunday) ช่องเวลา (`type="time"`, `aria-label` "Reminder time") และปุ่ม "Add reminder" |
| ปุ่มลบ | ปุ่ม "Remove" ต่อแถว `aria-label` `Remove reminder Mon 08:00` ลบทันทีไม่ถามยืนยัน (S-5) |
| goal ที่จบแล้ว | แสดงรายการอย่างเดียว ไม่มีฟอร์มและไม่มีปุ่ม "Remove" (backend ตรวจ 409 เองเสมอ UI ไม่ใช่การป้องกัน) |
| ข้อความ error | 400 `day_of_week` → "Choose a day of the week."; 400 `time` → "Enter a time as HH:MM (24-hour)."; 409 → "This reminder already exists, or the goal has ended." แล้วโหลดรายการใหม่; โหลดรายการไม่สำเร็จ → "Reminders could not be loaded." (S-15) |
| API client | เพิ่ม `getGoalReminders(goalId)`, `createGoalReminder(goalId, data)`, `deleteGoalReminder(goalId, reminderId)` ใน `frontend/src/api/goals.js`; เพิ่มข้อความใน `frontend/src/lib/messages.js` |

### ผลต่อโครงสร้างโค้ด

| ชั้น | เปลี่ยน? | รายละเอียด |
|---|---|---|
| ฐานข้อมูล | **เปลี่ยน schema** | ตารางใหม่ `goal_reminders` (migration 003) ไม่แตะตารางเดิม |
| API | เปลี่ยน | ไฟล์ใหม่ `routes/reminders.js` และ mount ใน `app.js` |
| Logic | เปลี่ยน | `validateReminder` ใน `src/lib/validate.js` |
| UI | เปลี่ยน | `GoalDetailPage.jsx` (หรือ component ใหม่สำหรับการ์ด), `api/goals.js`, `lib/messages.js`, `index.css` |
| เทสต์เดิม | เปลี่ยนเล็กน้อย | `fixtures.js` `cleanupPrefix` (S-13), `rbac.test.js` `PROTECTED_ENDPOINTS` |

---

## 3. Acceptance Criteria

| ID | เงื่อนไข (ผลที่สังเกตได้) | Requirement |
|---|---|---|
| **AC-F15-01** | Participant `POST /api/goals/:id/reminders` ด้วย `day_of_week` 1–7 และ `time` `HH:MM` ที่ถูกต้องใน goal ของตน → 201, body `{ reminder: { id, day_of_week, time } }` ไม่มี `goal_id` หรือ field อื่น, และข้อมูลอยู่ในฐานข้อมูล | FR-16, NFR-04, NFR-06 |
| **AC-F15-02** | `GET /api/goals/:id/reminders` → 200 `{ reminders }` เรียงตามวันแล้วเวลา; goal ที่ยังไม่มีช่อง → `[]`; ไม่รวมช่องของ goal อื่น (แม้เป็นของผู้ใช้คนเดียวกัน) | FR-16, BR-08 |
| **AC-F15-03** | ข้อมูลผิด → 400 `fields.<ชื่อ>`: `day_of_week` ที่ไม่ใช่จำนวนเต็ม 1–7 (0, 8, `"1"`, 1.5, null), `time` ที่ไม่ตรง `HH:MM` (`8:00`, `24:00`, `12:60`, `08:00:00`, ตัวเลข); field อื่น → `not allowed`; body ว่าง → รายงานทั้งสอง field; ไม่มีแถวถูกสร้าง | FR-16, NFR-06 |
| **AC-F15-04** | ช่องซ้ำ (goal, วัน, เวลา เดียวกัน) → 409 และเหลือ 1 แถว; วันเดียวกันต่างเวลา, เวลาเดียวกันต่างวัน, และค่าเดียวกันต่าง goal → 201 | FR-16 |
| **AC-F15-05** | ส่ง `POST` ค่าเดียวกันพร้อมกัน 5 คำขอ → สำเร็จ 1 และ 409 อีก 4 และมี 1 แถวในฐานข้อมูล | FR-16, NFR-05 |
| **AC-F15-06** | goal ที่จบแล้ว (`end_date < วันนี้`): `GET` → 200 ตามปกติ; `POST` และ `DELETE` → 409 และข้อมูลไม่เปลี่ยน; 409 มาก่อน 400 (ส่งข้อมูลผิดไป goal ที่จบแล้วได้ 409) | FR-16, BR-05 |
| **AC-F15-07** | `DELETE .../reminders/:reminderId` ของตนเอง → 204 และแถวหาย; ลบซ้ำ → 404; `:reminderId` ที่เป็นของ goal อื่น, ไม่มีอยู่ หรือไม่ใช่จำนวนเต็มบวก → 404 และไม่ลบอะไร | FR-16, BR-08 |
| **AC-F15-08** | PM → 403 ทั้งสาม endpoint; Participant B เรียก goal ของ A → 404; `:id` ผิดรูปแบบหรือไม่มีอยู่ → 404; ไม่ login → 401; body ของ error ไม่มีข้อมูลภายใน | BR-08, NFR-01, NFR-06 |
| **AC-F15-09** | ระบบไม่ส่งข้อความจริง: ไม่มี dependency หรือโค้ดสำหรับอีเมล push SMS หรือตัวตั้งเวลาเพิ่มใน `backend/package.json` และ `frontend/package.json` และหน้าจอบอกว่า "No messages are sent." | FR-16 |
| **AC-F15-10** | ใน UI Participant เพิ่มช่องเตือนได้และรายการอัปเดตทันทีโดยไม่ reload, ลบได้, ค่าตรงหลัง reload, ข้อความ error แปลแล้ว (400 และ 409), goal ที่จบแล้วเห็นรายการแต่ไม่มีฟอร์มและปุ่มลบ, และถ้าโหลดรายการไม่สำเร็จ หน้ายังใช้งานได้ | FR-16 |

---

## 4. Software Test Specification

ไฟล์เทสต์:
- เพิ่มใน `backend/tests/validate.test.js`: unit ของ `validateReminder`
- `backend/tests/reminders.test.js`: integration
- เพิ่ม `['get', '/api/goals/1/reminders']`, `['post', '/api/goals/1/reminders']`, `['delete', '/api/goals/1/reminders/1']` ใน `PROTECTED_ENDPOINTS` ของ `backend/tests/rbac.test.js`
- `frontend/src/tests/reminders.test.jsx`: UI (Vitest)

สภาพแวดล้อม: ใช้ `helpers/test-env.js` และ `helpers/fixtures.js` (`createUser()`, `loginAs()`, `todayBkk()`, `addDays()`, `cleanupPrefix()` ที่แก้ตาม S-13); goal และข้อมูลเก่าสร้างผ่าน SQL ตรงๆ; **ทุก test ใช้ข้อมูลที่ setup ใหม่ของตัวเอง** และฐานข้อมูลทดสอบต้องรัน `npm run migrate` แล้ว

เว้นแต่ precondition จะระบุไว้เป็นอย่างอื่น goal active มี `start_date = วันนี้ − 30` และ `end_date = วันนี้ + 30`

### Unit: `validateReminder(body)`

| ID Test | AC | Input | Expected |
|---|---|---|---|
| **TEST-F15-01a** | AC-F15-03 | `{ day_of_week: 1, time: "08:00" }` และ `{ day_of_week: 7, time: "23:59" }` และ `{ day_of_week: 3, time: "00:00" }` | `ok: true`, `fields` ว่าง |
| **TEST-F15-01b** | AC-F15-03 | `day_of_week` = 0, 8, -1, 1.5, `"1"`, null, true (time ถูก) | `ok: false`, `fields.day_of_week = "integer 1 to 7 required"` ทุกกรณี และไม่มี `fields.time` |
| **TEST-F15-01c** | AC-F15-03 | `time` = `"8:00"`, `"24:00"`, `"12:60"`, `"08:00:00"`, `"0800"`, `""`, `800`, null (day_of_week ถูก) | `ok: false`, `fields.time = "HH:MM (24-hour) required"` ทุกกรณี และไม่มี `fields.day_of_week` |
| **TEST-F15-01d** | AC-F15-03 | `{ day_of_week: 1, time: "08:00", goal_id: 2, id: 9 }` | `ok: false`, `fields.goal_id = "not allowed"`, `fields.id = "not allowed"` |
| **TEST-F15-01e** | AC-F15-03 | body = `{}`, `null`, `undefined`, `"x"`, `[]` | `ok: false`, มีทั้ง `fields.day_of_week` และ `fields.time` |
| **TEST-F15-01f** | AC-F15-03 | `{ day_of_week: 9, time: "99:99" }` | รายงานทั้งสอง field พร้อมกัน |

### API integration

| ID Test | AC | Precondition | Input / Action | Expected |
|---|---|---|---|---|
| **TEST-F15-02** | AC-F15-01 | Participant A, goal active | `POST` `{ day_of_week: 1, time: "08:00" }` | 201; body `toEqual({ reminder: { id: <number>, day_of_week: 1, time: "08:00" } })`; DB มี 1 แถวของ goal นี้ (`remind_time` = 08:00) |
| **TEST-F15-03a** | AC-F15-02 | แทรกผ่าน SQL: (6, 09:00), (1, 20:30), (1, 08:00) | `GET` | 200; ลำดับ (1, 08:00), (1, 20:30), (6, 09:00); รูปแบบ `time` เป็น `HH:MM` ไม่มีวินาที |
| **TEST-F15-03b** | AC-F15-02 | goal ไม่มีช่อง | `GET` | 200 `{ reminders: [] }` |
| **TEST-F15-03c** | AC-F15-02 | ผู้ใช้ A มี goalX (1 ช่อง) และ goalY จาก template อื่น (2 ช่อง) | `GET` ของ goalX | มีเฉพาะ 1 ช่องของ goalX |
| **TEST-F15-04a** | AC-F15-03 | goal active | `POST` `{ day_of_week: 0, time: "08:00" }` | 400 `fields.day_of_week`; ไม่มีแถวใน DB |
| **TEST-F15-04b** | AC-F15-03 | goal active | `POST` `{ day_of_week: 1, time: "24:00" }` | 400 `fields.time`; ไม่มีแถวใน DB |
| **TEST-F15-04c** | AC-F15-03 | goal active | `POST` `{ day_of_week: 1, time: "08:00", goal_id: 999 }` และ `POST` ว่าง `{}` | แรก: 400 `fields.goal_id = "not allowed"`; หลัง: 400 มีทั้งสอง field; ไม่มีแถวใน DB และไม่มีแถวสังกัด goal 999 |
| **TEST-F15-05a** | AC-F15-04 | มีช่อง (1, 08:00) แล้ว | `POST` ซ้ำค่าเดิม | 409 `{ error: "Conflict" }`; DB ยังมี 1 แถว |
| **TEST-F15-05b** | AC-F15-04 | มีช่อง (1, 08:00) แล้ว | `POST` (1, 09:00), `POST` (2, 08:00) | 201 ทั้งคู่; DB มี 3 แถว |
| **TEST-F15-05c** | AC-F15-04 | goalX และ goalY ของผู้ใช้เดียวกัน | `POST` (1, 08:00) ใน goalX แล้วใน goalY | 201 ทั้งคู่ |
| **TEST-F15-06** | AC-F15-05 | goal active ไม่มีช่อง | `POST` (1, 08:00) พร้อมกัน 5 คำขอ (`Promise.all`) | ตอบ 201 จำนวน 1 และ 409 จำนวน 4; DB มี 1 แถว |
| **TEST-F15-07a** | AC-F15-06 | goal `end_date = วันนี้ − 1` (SQL) มี 1 ช่อง | `GET` | 200 และมี 1 ช่อง |
| **TEST-F15-07b** | AC-F15-06 | goal เดียวกัน | `POST` (2, 10:00) ที่ถูกต้อง | 409; DB ยังมี 1 แถว |
| **TEST-F15-07c** | AC-F15-06 | goal เดียวกัน | `POST` ข้อมูลผิด `{ day_of_week: 0, time: "x" }` | **409** (ไม่ใช่ 400, S-7) |
| **TEST-F15-07d** | AC-F15-06 | goal เดียวกัน | `DELETE` ช่องที่มี | 409; DB ยังมีแถวเดิม |
| **TEST-F15-07e** | AC-F15-06 | goal `end_date = วันนี้` มี `status='active'` ใน DB | `POST` ที่ถูกต้อง | 201 (วันสิ้นสุด = วันนี้ ยัง active); และ goal ที่ `end_date = วันนี้ − 1` แต่ `status='active'` ใน DB ตอบ 409 (ตัดสินจาก `end_date` ไม่ดู `status`) |
| **TEST-F15-08a** | AC-F15-07 | มี 1 ช่อง | `DELETE` ช่องนั้น | 204 ไม่มี body; แถวหายจาก DB |
| **TEST-F15-08b** | AC-F15-07 | ลบช่องไปแล้ว | `DELETE` ซ้ำ | 404 |
| **TEST-F15-08c** | AC-F15-07 | goalX มีช่อง r1, goalY (ผู้ใช้เดียวกัน) มีช่อง r2 | `DELETE /api/goals/<goalX>/reminders/<r2>` | 404 และ r2 ยังอยู่ใน DB |
| **TEST-F15-08d** | AC-F15-07 | Participant | `:reminderId` = "abc", 0, -1, 999999999, 1234567890 | 404 ทุกกรณี และไม่เป็น 500 |
| **TEST-F15-09a** | AC-F15-08 | PM login | `GET`, `POST` (ถูกต้อง), `DELETE` ของ goal ใดๆ | 403 `{ error: "Forbidden" }` ทั้งสาม และ DB ไม่เปลี่ยน |
| **TEST-F15-09b** | AC-F15-08 | Participant B, goal และช่องของ A | `GET`, `POST`, `DELETE` | 404 `{ error: "Not Found" }` ทั้งสาม; DB ไม่เปลี่ยน; body ไม่มีข้อมูลช่อง |
| **TEST-F15-09c** | AC-F15-08 | Participant | `:id` = "abc", 0, -1, 999999999, 1234567890 กับทั้งสาม method | 404 ทุกกรณี |
| **TEST-F15-09d** | AC-F15-08 | ไม่ login / cookie ปลอม | ทั้งสาม endpoint | 401 (ผ่าน `PROTECTED_ENDPOINTS` ของ `rbac.test.js`) |
| **TEST-F15-10** | AC-F15-01, 04 | ฐานข้อมูลทดสอบ | INSERT ตรงด้วย SQL: `day_of_week = 8`; `day_of_week = 0`; ซ้ำ `(goal, day, time)` | ทั้งสามถูกฐานข้อมูลปฏิเสธ (check / unique constraint) และตารางมี constraint `uq_goal_reminders_slot` |
| **TEST-F15-11** | AC-F15-09 | repo | อ่าน `backend/package.json` และ `frontend/package.json` | ไม่มี dependency ชื่อ nodemailer, web-push, twilio, node-cron, node-schedule, agenda, bull (เทียบกับรายการห้ามใน contract) |

### UI

| ID Test | AC | Level | Precondition | Input / Action | Expected |
|---|---|---|---|---|---|
| **TEST-F15-12a** | AC-F15-10 | UI (Vitest, mock API) | mock `getGoalReminders` คืน (1, 08:00) และ (6, 09:00) | render หน้ารายละเอียด goal | เห็น "Mon 08:00" ก่อน "Sat 09:00" และข้อความ "Reminders are shown here only. No messages are sent." |
| **TEST-F15-12b** | AC-F15-10 | UI (Vitest, mock API) | mock คืน `[]` | render หน้า | เห็น "No reminders yet." |
| **TEST-F15-12c** | AC-F15-10 | UI (Vitest, mock API) | mock `createGoalReminder` สำเร็จ; `getGoalReminders` ครั้งหลังมีช่องใหม่ | เลือก Tuesday, กรอกเวลา 07:30, กด "Add reminder" | เรียก `createGoalReminder(id, { day_of_week: 2, time: "07:30" })`; "Tue 07:30" ปรากฏโดยไม่ reload |
| **TEST-F15-12d** | AC-F15-10 | UI (Vitest, mock API) | mock `createGoalReminder` reject 400 `fields.time` | กด "Add reminder" | เห็น "Enter a time as HH:MM (24-hour)." และรายการเดิมยังอยู่ |
| **TEST-F15-12e** | AC-F15-10 | UI (Vitest, mock API) | mock `createGoalReminder` reject 409 | กด "Add reminder" | เห็น "This reminder already exists, or the goal has ended." และมีการโหลดรายการซ้ำ |
| **TEST-F15-12f** | AC-F15-10 | UI (Vitest, mock API) | มีช่อง "Mon 08:00"; mock `deleteGoalReminder` สำเร็จ | กด "Remove reminder Mon 08:00" | เรียก `deleteGoalReminder(id, <reminderId>)` โดยไม่เรียก `window.confirm`; แถวหายหลังโหลดรายการใหม่ |
| **TEST-F15-12g** | AC-F15-10 | UI (Vitest, mock API) | goal `end_date < วันนี้` มี 1 ช่อง | render หน้า | เห็นรายการ แต่ไม่มีปุ่ม "Add reminder" และไม่มีปุ่ม "Remove" |
| **TEST-F15-12h** | AC-F15-10 | UI (Vitest, mock API) | mock `getGoalReminders` reject (500) | render หน้า | การ์ดแสดง "Reminders could not be loaded." ส่วน progress และรายการ entry ยังแสดง |
| **TEST-F15-13** | AC-F15-10 | UI (manual demo พร้อม screenshot) | Participant, goal active ไม่มีช่อง | เปิดหน้า → เพิ่ม Monday 08:00 → เพิ่ม Saturday 09:00 → เพิ่ม Monday 08:00 ซ้ำ → ลบ "Mon 08:00" → reload | รายการตามลำดับ "Mon 08:00" แล้ว "Sat 09:00"; ซ้ำแล้วเห็นข้อความ 409; หลังลบเหลือ "Sat 09:00"; หลัง reload ตรงกัน |

---

## 5. Definition of Done และหลักฐาน

- [ ] contract นี้ผ่าน review ของ atiwit และ commit ก่อนโค้ดและเทสต์ (commit แยก)
- [ ] เทสต์ทุกข้อใน §4 (ยกเว้น TEST-F15-13) เขียนก่อนโค้ด และบันทึกผลรันที่ **fail** พร้อม commit — `evidence/F-15-red-run.txt`, `evidence/F-15-ui-red-run.txt`
- [ ] โค้ดครบตาม §2 (migration, API, Logic, UI) และ `npm test` ผ่านทุกเทสต์ทั้ง backend และ frontend — `evidence/F-15-green-run.txt`, `evidence/F-15-ui-green-run.txt`
- [ ] TEST-F15-13 รันบน candidate แล้ว พร้อม screenshot ที่ระบุ version
- [ ] **ทั้ง test suite** ยังผ่าน (regression ของ Sprint 1–2 และ F-13 โดยเฉพาะเทสต์ที่ล้างข้อมูลหลังแก้ `cleanupPrefix`) และ endpoint ใหม่อยู่ใน `PROTECTED_ENDPOINTS`
- [ ] migration `003_goal_reminders.sql` รันซ้ำได้ (idempotent) และ apply สำเร็จทั้งบนฐานข้อมูลใหม่และฐานข้อมูลที่มี migration 001–002 อยู่แล้ว
- [ ] response ไม่มี `goal_id` หรือ secret; error ไม่มี SQL/stack
- [ ] ไม่มี dependency สำหรับส่งข้อความจริงหรือตัวตั้งเวลา (TEST-F15-11)
- [ ] `docs/traceability.md` อัปเดตแถว FR-16 ด้วย AC/TEST, ผลรัน และ commit SHA
- [ ] PR เข้า `sprint-3-staging` ผ่าน review จากเพื่อน
- [ ] merge เข้า `main` อยู่ใน release Sprint 3 และปิด Issue ของ F-15 แล้ว

---

## 6. ประวัติการเปลี่ยนแปลง Contract

| วันที่ | เวอร์ชัน | การเปลี่ยนแปลง | เหตุผล |
|---|---|---|---|
| 2026-11-29 | 1.0 | สร้างร่าง | ก่อนเริ่ม implement (Deliverable 2: F-15 ต้องมี contract) |
