# Contract: F-05 การบันทึกกิจกรรมรายวัน + F-06 การคำนวณความคืบหน้า

**Sprint:** 1 | **Issue:** #4 | **Branch:** `feature/entry-progress`
**อ้างอิง SRS:** FR-08, FR-09, FR-10, BR-01, BR-02, BR-03, BR-05, BR-06, BR-08, BR-09, NFR-05
**เวอร์ชัน:** 1.1 | **วันที่:** 2026-11-29 (v1.0: 2026-11-07)
**การแก้ไข v1.1:** Lab 7 change request #60 (BR-01 สะสมนาที) ผู้แก้ @Alongkron1234 ผู้ review @atiwit ส่วนที่แก้มีเครื่องหมาย **[v1.1]**
**ผู้ทำ:** @atiwit | **ผู้ review:** @Alongkron1234

---

## 1. Feature SDS

### พฤติกรรมและ Workflow

**F-05:** Participant บันทึกจำนวนนาทีที่ศึกษาในแต่ละวัน ภายใต้เป้าหมายที่ตนสร้างไว้  
ระบบตรวจสอบ: (1) เจ้าของ goal, (2) goal ยัง active, (3) `minutes` อยู่ในช่วงที่ template กำหนด, (4) `entry_date` ถูกต้องตาม BR-03, (5) **[v1.1]** ถ้าวันนั้นมี entry แล้ว บวกนาทีเข้า entry เดิม โดยยอดรวมของวันต้องไม่เกิน `template.max_value`

**F-06:** Participant ดูความคืบหน้าของเป้าหมาย (ยอดรวมนาที, เป้าหมาย, เปอร์เซ็นต์) และดูประวัติ entry ทั้งหมดเรียงตามวันที่ล่าสุดก่อน

ใช้ middleware จาก F-02 ทุก endpoint: `requireAuth` → `requireRole('participant')` → `ownedBy(goalOwner)`

### กฎและการตัดสินใจ (ขอให้ reviewer ยืนยัน)

| # | การตัดสินใจ | เหตุผล |
|---|---|---|
| S-1 | บันทึก entry ใน goal ที่ `end_date < วันนี้` หรือ `status = 'ended'` → **409** `{"error":"Conflict"}` | BR-05 (entry side) |
| S-2 | "วันนี้" ในทุก endpoint ใช้ `todayBangkok()` จาก `src/lib/dates.js` | A-02, S-11 ของ F-03/F-04 |
| S-3 | `minutes` ต้องเป็นจำนวนเต็ม อยู่ในช่วง `[template.min_value, template.max_value]` ไม่ใช่แค่ [1, 960] | BR-02 |
| S-4 | **[v1.1]** บันทึกวันที่ยังไม่มี entry → สร้างแถวใหม่ **201**; บันทึกวันที่มี entry แล้ว → บวก `minutes` เข้าแถวเดิม **200** และส่งยอดรวมใหม่กลับไป; ยอดรวมของวันเกิน `template.max_value` → **400** `fields.minutes = "daily total exceeds template max"` และข้อมูลไม่เปลี่ยน ทำด้วย SQL คำสั่งเดียว (`INSERT ... ON CONFLICT (goal_id, entry_date) DO UPDATE ... WHERE ยอดรวม <= max_value`) จึงถูกต้องเมื่อส่งพร้อมกัน ไม่ต้องแก้ schema (v1.0: ซ้ำวัน → 409) | BR-01, NFR-05 |
| S-12 | **[v1.1]** ลำดับการตรวจไม่เปลี่ยน: 401 → 403 → 404 → 409 (goal ended) → 400 (ค่าของคำขอผิด BR-02/BR-03) → 400 (ยอดรวมเกินเพดาน) แต่ละคำขอยังต้องอยู่ในช่วง `[min_value, max_value]` | BR-02, BR-05 |
| S-5 | `percent` แสดงสูงสุด 100.0 (capped) แต่ `total_minutes` แสดงค่าจริงเกินก็ได้; `percent` ปัดเป็น 1 ทศนิยม | BR-06 |
| S-6 | Response ไม่มีฟิลด์ `goal_id`, `user_id`, `created_at`, `updated_at`; entry ส่งเฉพาะ `id, entry_date, minutes` | NFR-06, BR-08 |
| S-7 | PM เรียก endpoint entry/progress → **403**; Participant เรียก entry ของ goal คนอื่น → **404** | BR-08 |
| S-8 | History `/entries` เรียง `entry_date DESC` | FR-10 |
| S-9 | `entry_date` ที่ไม่ถูกรูปแบบ / ไม่มีจริง / อนาคต / เกิน 7 วัน / นอกช่วง goal → **400** พร้อม `fields` | BR-03 |
| S-10 | ข้อความใน `fields` เป็นค่าคงที่ ไม่ใช้ err.message ของ library | S-10 ของ F-03/F-04 |
| S-11 | บันทึกวันสุดท้ายของ goal (`entry_date = end_date = วันนี้`) → **201** ยังถือเป็น active | BR-05 (end_date รวมวันนั้น) |

### Dependencies

F-07 (ตาราง `habit_entries`, `goals`, `activity_templates`), F-01/F-02 (session, middleware, error handler), F-04 (goal เป็นฐานของ entry)  
F-05/F-06 เป็น prerequisite ของ UI-01 (issue #6)

### นอกขอบเขต

แก้ไข/ลบ entry (F-11, Sprint 2), streak (F-13, Sprint 3), สรุปและกรอง (F-14, Sprint 3), หน้าจอ UI ของ F-05/F-06 (อยู่ใน UI-01 issue #6)

---

## 2. สเปก API / Data / UI

### API (JSON ทั้งหมด)

| Method + Path | สิทธิ์ | Request body | สำเร็จ | ล้มเหลว |
|---|---|---|---|---|
| `POST /api/goals/:id/entries` | Participant (เจ้าของ goal) | `{ "entry_date": "YYYY-MM-DD", "minutes": integer }` | **201** สร้างใหม่ หรือ **200** บวกเข้าแถวเดิม **[v1.1]** ทั้งคู่ `{ "entry": { id, entry_date, minutes } }` โดย `minutes` คือยอดรวมของวัน | 400 (validation + fields รวมยอดเกินเพดาน), 401, 403, 404 (goal ไม่มี/ของคนอื่น), 409 (goal ended) |
| `GET /api/goals/:id/progress` | Participant (เจ้าของ goal) | – | **200** `{ "progress": { total_minutes, target_minutes, percent } }` | 401, 403, 404 |
| `GET /api/goals/:id/entries` | Participant (เจ้าของ goal) | – | **200** `{ "entries": [ {id, entry_date, minutes}, ... ] }` เรียง `entry_date DESC` | 401, 403, 404 |

- response ไม่มีฟิลด์ `goal_id`, `user_id`, `created_at`, `updated_at`, `password_hash`
- ข้อความใน `fields` (คงที่):
  - `entry_date: "date YYYY-MM-DD"` — รูปแบบผิด/วันที่ไม่มีจริง
  - `entry_date: "must not be in the future"` — วันที่อนาคต
  - `entry_date: "must be within last 7 days"` — เกิน 7 วันที่ผ่านมา
  - `entry_date: "must be within goal period"` — นอกช่วง [start_date, end_date] ของ goal
  - `minutes: "integer required"` — ไม่ใช่จำนวนเต็ม / ไม่ใช่ตัวเลข / ทศนิยม
  - `minutes: "out of template range"` — นอกช่วง [template.min_value, template.max_value]
  - `minutes: "daily total exceeds template max"` — **[v1.1]** ยอดเดิมของวันบวกค่าที่ส่งมาเกิน template.max_value
- 409 ตอบ `{"error":"Conflict"}` (มีอยู่แล้วใน `errors.js` CLIENT_MESSAGES) **[v1.1]** ใช้เฉพาะกรณี goal ended

### UI [v1.1]

หน้ารายละเอียด goal (`GoalDetailPage.jsx`) ฟอร์มบันทึกเดิม:
- สร้างใหม่ (ยอดที่ได้กลับเท่ากับค่าที่ส่ง): แสดง "Habit entry recorded successfully!" เหมือนเดิม
- บวกเข้าแถวเดิม (ยอดที่ได้กลับมากกว่าค่าที่ส่ง): แสดง "Added <n> min. Total for <date> is now <total> min."
- ได้ 400 `daily total exceeds template max`: แสดงใต้ช่อง minutes ว่า "The total for one day cannot exceed <max> minutes."
- ได้ 409: แสดง "This goal has ended." (ไม่มีกรณีซ้ำวันแล้ว)
- รายการ entry, progress และ streak โหลดใหม่หลังบันทึกเหมือนเดิม

### ผลต่อโครงสร้างโค้ด

| ชั้น | เปลี่ยน? | รายละเอียด |
|---|---|---|
| ฐานข้อมูล | **ไม่เปลี่ยน schema** | ใช้ตาราง `habit_entries` และ constraint `uq_habit_entries_goal_date` เดิม **[v1.1]** constraint ยังเป็นตัวรับประกันวันละ 1 แถว และเป็นเป้าหมายของ `ON CONFLICT` ไม่มี migration |
| API | เปลี่ยน | เพิ่ม `routes/entries.js`; mount ใน `app.js` ที่ `/api/goals` |
| Logic | เปลี่ยน | เพิ่มฟังก์ชัน `validateEntry(body, goal, template, today)` ใน `src/lib/validate.js` |
| DB client | **ไม่เปลี่ยน** | DATE type parser ตั้งไว้แล้วใน `db.js` |
| UI | ไม่เปลี่ยนใน v1.0 | อยู่ใน UI-01 (issue #6) **[v1.1]** แก้ข้อความใน `GoalDetailPage.jsx` และเพิ่มข้อความใน `lib/messages.js` ตามหัวข้อ UI |

---

## 3. Acceptance Criteria

| ID | เงื่อนไข (ผลที่สังเกตได้) | Requirement |
|---|---|---|
| **AC-F05-01** | Participant บันทึก entry ด้วยข้อมูลถูกต้อง → 201; `id, entry_date, minutes` อยู่ใน response; แถวอยู่ใน DB; response ไม่มี `goal_id/user_id/created_at/updated_at` | FR-08 |
| **AC-F05-02** | **[v1.1]** บันทึกวันที่ยังไม่มี entry → 201; บันทึกซ้ำวันเดียวกันใน goal เดียวกัน → 200 `entry.id` เดิม `entry.minutes` = ยอดเดิม + ค่าที่ส่ง; DB มีแถวเดียว (v1.0: ซ้ำ → 409) | BR-01, FR-08 |
| **AC-F05-03** | `minutes` ไม่ใช่จำนวนเต็ม (ทศนิยม, string, ≤0, null, ขาด) → 400 `fields.minutes`; `minutes` นอกช่วง template → 400 `fields.minutes` | BR-02 |
| **AC-F05-04** | `entry_date` อนาคต → 400; เกิน 7 วัน → 400; นอกช่วง goal → 400; รูปแบบผิด/ไม่มีจริง → 400; ทุกกรณีมี `fields.entry_date` | BR-03 |
| **AC-F05-05** | บันทึกใน goal ที่ `end_date` ผ่านไปแล้ว (ended) → 409; บันทึก `entry_date = end_date = วันนี้` → 201 | BR-05 |
| **AC-F05-06** | PM เรียก `POST /api/goals/:id/entries` → 403; Participant เรียก endpoint ภายใต้ goal ของคนอื่น → 404 | BR-08 |
| **AC-F05-07** | **[v1.1]** ยอดรวมของวันเท่ากับ `max_value` พอดี → 200; ยอดรวมเกิน `max_value` แม้ 1 นาที → 400 `fields.minutes = "daily total exceeds template max"` และยอดใน DB ไม่เปลี่ยน | BR-01, BR-02 |
| **AC-F05-08** | **[v1.1]** ส่งคำขอวันเดียวกันพร้อมกัน 5 คำขอ → ไม่มี 500; DB มีแถวเดียว; ยอดสุดท้ายเท่ากับผลรวมของคำขอที่สำเร็จและไม่เกิน `max_value`; ถ้าไม่เกินเพดาน ทุกคำขอสำเร็จ (201 หนึ่งครั้ง ที่เหลือ 200) | NFR-05 |
| **AC-F05-09** | **[v1.1]** หลังบวก progress, ประวัติ และ streak ใช้ยอดรวมใหม่ (นับเป็น 1 วัน); goal ended ยังได้ 409; ผู้ใช้อื่นบวกเข้า goal ของเราไม่ได้ (404) และยอดไม่เปลี่ยน | BR-05, BR-06, BR-08 |
| **AC-F05-10** | **[v1.1]** UI แสดงข้อความตามหัวข้อ UI: บวกเพิ่มแสดงยอดรวมใหม่ของวัน และเกินเพดานแสดงข้อความใต้ช่อง minutes | FR-08 |
| **AC-F06-01** | `GET /api/goals/:id/progress` คืน `total_minutes` (ยอดรวมจริง), `target_minutes` (จาก goal), `percent` (1 ทศนิยม capped ที่ 100.0) | FR-09, BR-06 |
| **AC-F06-02** | `GET /api/goals/:id/entries` คืนรายการ entry เรียง `entry_date DESC`; เห็นเฉพาะ entry ของ goal ตนเอง | FR-10, BR-08 |
| **AC-F06-03** | PM เรียก `GET progress/entries` → 403; Participant เรียก endpoint ของ goal คนอื่น → 404 | BR-08 |

---

## 4. Software Test Specification

ไฟล์เทสต์: `backend/tests/entries.test.js` (integration), `backend/src/lib/validate.js` (unit ตรวจผ่าน existing `validate.test.js`) **[v1.1]** เทสต์ใหม่ของ Lab 7: `backend/tests/entry-accumulate.test.js` (TEST-F05-02c, 08a–e) และ `frontend/src/tests/entry-accumulate.test.jsx` (TEST-F05-UI-01–03)  
Level: API integration (supertest + Postgres จริง)  
สภาพแวดล้อม: ใช้ `helpers/test-env.js`; ผู้ใช้ทดสอบสร้างเองผ่าน `createUser()`; `entry_date` คำนวณจาก `todayBkk()` + `addDays()` ไม่ hard-code

| ID Test | AC | Precondition | Action | Expected |
|---|---|---|---|---|
| **TEST-F05-01** | AC-F05-01 | Participant login, มี active goal | `POST /api/goals/:id/entries` ด้วย entry_date = วันนี้, minutes อยู่ในช่วง template | 201; body มี `entry.id, entry.entry_date, entry.minutes`; ไม่มี `goal_id/user_id/created_at/updated_at`; query DB พบแถว |
| **TEST-F05-02a** | AC-F05-02 | **[v1.1]** template min=10, max=120, มี entry วันนี้ 30 นาที | `POST` วันเดิม minutes=20 | 200; `entry.id` เดิม; `entry.minutes` = 50; DB มีแถวเดียวค่า 50 (v1.0: 409) |
| **TEST-F05-02b** | AC-F05-08 | **[v1.1]** ไม่มี entry, max=120 | ส่ง 5 request พร้อมกัน minutes=20 (Promise.all) | 201 หนึ่งครั้ง, 200 สี่ครั้ง; DB มีแถวเดียวค่า 100; ไม่มี 500 (v1.0: 201 หนึ่งครั้ง 409 สี่ครั้ง) |
| **TEST-F05-02c** | AC-F05-02 | **[v1.1]** ไม่มี entry | `POST` minutes=30 แล้ว `POST` วันเดิม minutes=10 | ครั้งแรก 201 `minutes`=30; ครั้งที่สอง 200 id เดียวกัน `minutes`=40 |
| **TEST-F05-08a** | AC-F05-07 | **[v1.1]** max=120, มี entry 100 นาที | `POST` วันเดิม minutes=20 | 200 `minutes`=120 (เท่าเพดานพอดี) |
| **TEST-F05-08b** | AC-F05-07 | **[v1.1]** max=120, มี entry 100 นาที | `POST` วันเดิม minutes=21 | 400 `fields.minutes` = "daily total exceeds template max"; DB ยังเป็น 100 |
| **TEST-F05-08c** | AC-F05-08 | **[v1.1]** ไม่มี entry, max=120 | ส่ง 5 request พร้อมกัน minutes=40 | สำเร็จ 3 (201 หนึ่ง, 200 สอง), 400 สอง; DB มีแถวเดียวค่า 120; ไม่มี 500 |
| **TEST-F05-08d** | AC-F05-09 | **[v1.1]** target 200, บันทึกวันนี้ 30 แล้ว 20 | `GET progress`, `GET entries`, `GET streak` | total_minutes 50, percent 25.0; entries มี 1 แถว minutes 50; streak current 1 longest 1 |
| **TEST-F05-08e** | AC-F05-09 | **[v1.1]** goal ของ A มี entry วันนี้ 30 | B `POST` วันเดิม minutes=20; goal ที่ end_date = เมื่อวานและมี entry วันนั้น `POST` วันเดิม | B → 404 และยอดของ A ยัง 30; goal ended → 409 |
| **TEST-F05-UI-01** | AC-F05-10 | **[v1.1]** API จำลองตอบ entry minutes=50 เมื่อส่ง 20 | กรอก 20 แล้วกด Record | แสดง "Added 20 min. Total for <date> is now 50 min." |
| **TEST-F05-UI-02** | AC-F05-10 | **[v1.1]** API จำลองตอบ 400 `fields.minutes` = "daily total exceeds template max" | กด Record | แสดง "The total for one day cannot exceed 120 minutes." |
| **TEST-F05-UI-03** | AC-F05-10 | **[v1.1]** API จำลองตอบ entry minutes เท่ากับค่าที่ส่ง | กด Record | แสดง "Habit entry recorded successfully!" เหมือนเดิม |
| **TEST-F05-03a** | AC-F05-03 | Participant, active goal | `minutes` = 1.5 (ทศนิยม), "60" (string), null, ขาด field | ทุกกรณี 400 มี `fields.minutes` |
| **TEST-F05-03b** | AC-F05-03 | template min=10, max=120 | `minutes` = 9 (< min), 121 (> max), 10 (ขอบล่าง), 120 (ขอบบน) | 9, 121 → 400 `fields.minutes`; 10, 120 → 201 |
| **TEST-F05-04a** | AC-F05-04 | Participant, active goal | `entry_date` = พรุ่งนี้ (อนาคต) | 400 `fields.entry_date` |
| **TEST-F05-04b** | AC-F05-04 | เหมือนข้างบน | `entry_date` = วันนี้ − 8 วัน (เกิน 7 วัน) | 400 `fields.entry_date` |
| **TEST-F05-04c** | AC-F05-04 | goal ที่ start_date = วันนี้ − 2 วัน | `entry_date` = วันนี้ − 3 วัน (ก่อน start_date) | 400 `fields.entry_date` |
| **TEST-F05-04d** | AC-F05-04 | เหมือนข้างบน | `entry_date` = "2026-02-30" (ไม่มีจริง), "not-a-date" | ทั้งคู่ 400 `fields.entry_date` |
| **TEST-F05-04e** | AC-F05-04 | เหมือนข้างบน | `entry_date` = วันนี้ (ขอบ) | 201 |
| **TEST-F05-04f** | AC-F05-04 | เหมือนข้างบน | `entry_date` = วันนี้ − 7 วัน (ขอบล่าง 7 วัน) | 201 (ถ้าอยู่ใน goal period) |
| **TEST-F05-05a** | AC-F05-05 | goal ที่ end_date = เมื่อวาน (ตั้งผ่าน SQL) | `POST /entries` | 409 `{"error":"Conflict"}` |
| **TEST-F05-05b** | AC-F05-05 | goal ที่ start_date = วันนี้, end_date = วันนี้ | `POST /entries` entry_date = วันนี้, minutes ถูกต้อง | 201 |
| **TEST-F05-06a** | AC-F05-06 | PM login | `POST /api/goals/:id/entries` | 403 |
| **TEST-F05-06b** | AC-F05-06 | Participant B ที่ไม่ใช่เจ้าของ goal | `POST /api/goals/:id/entries` (goal ของ A) | 404 |
| **TEST-F06-01a** | AC-F06-01 | Participant มี 2 entries: 60 min, 90 min; target_minutes = 200 | `GET /api/goals/:id/progress` | 200 `{ total_minutes:150, target_minutes:200, percent:75.0 }` |
| **TEST-F06-01b** | AC-F06-01 | total_minutes > target_minutes (เกินเป้า) | `GET progress` | percent = 100.0 (capped); total_minutes = ค่าจริง |
| **TEST-F06-01c** | AC-F06-01 | ไม่มี entry | `GET progress` | total_minutes = 0, percent = 0.0 |
| **TEST-F06-02** | AC-F06-02 | มี 3 entries วันต่างกัน | `GET /api/goals/:id/entries` | 200 `{ entries: [...] }` เรียง entry_date DESC; ไม่มี `goal_id/user_id` |
| **TEST-F06-03a** | AC-F06-03 | PM login | `GET /api/goals/:id/progress` และ `GET /api/goals/:id/entries` | 403 ทั้งคู่ |
| **TEST-F06-03b** | AC-F06-03 | Participant B | endpoint ของ goal A | 404 ทั้งคู่ |
| **TEST-F05-07** | NFR-01 | ไม่ login | `POST /entries`, `GET /progress`, `GET /entries` | 401 (เพิ่มใน PROTECTED_ENDPOINTS ของ rbac.test.js) |

---

## 5. Definition of Done และหลักฐาน

- [x] contract นี้ commit ก่อนโค้ดและเทสต์ (commit แยก) — `a1590fe`
- [x] เทสต์ทุกข้อใน §4 เขียนก่อนโค้ดและบันทึกผลรัน **fail** พร้อม commit — เทสต์ `1fd8142`, ผลรัน `evidence/F-05-F-06-red-run.txt` (33 fail / 138 pass)
- [x] โค้ดครบตาม §2 และ `npm test` ผ่านทุกเทสต์ — โค้ด `5370950`, ผลรัน `evidence/F-05-F-06-green-run.txt` (171/171)
- [x] เทสต์ของ F-07, F-01, F-02, F-03, F-04 ยังผ่าน (รวมอยู่ใน 171/171) (regression) และ endpoint ใหม่อยู่ใน `PROTECTED_ENDPOINTS`
- [x] response ไม่มี `goal_id`, `user_id`, secret; ไม่มี SQL/stack ใน error
- [x] `docs/traceability.md` อัปเดตแถว FR-08–10, BR-01, BR-02 (entry), BR-03, BR-05 (entry), BR-06, BR-08 (entry/progress), BR-09 (entry), NFR-01, NFR-05 ด้วยเลข AC/TEST และ commit SHA
- [ ] PR เข้า `sprint-1-staging` ผ่าน review จาก @Alongkron1234

---

## 6. ประวัติการเปลี่ยนแปลง Contract

| วันที่ | การเปลี่ยนแปลง | เหตุผล |
|---|---|---|
| 2026-11-07 | สร้าง v1.0 (ร่าง) | ก่อนเริ่ม implement |
| 2026-11-29 | v1.1: แก้ S-4, API, UI, AC-F05-02, TEST-F05-02a/b; เพิ่ม S-12, AC-F05-07 ถึง 10, TEST-F05-02c, 08a–e, UI-01–03 | Lab 7 change request #60 (SRS v0.3 BR-01) แก้ก่อน implement |
