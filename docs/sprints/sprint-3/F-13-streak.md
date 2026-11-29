# Contract: F-13 Streak

**Sprint:** 3 | **Issue:** #54 | **Branch:** `feature/f13-streak-impl` (contract v1.0 อยู่ใน `feature/f13-streak`, PR #53)
**อ้างอิง SRS:** FR-14, BR-01, BR-03, BR-05, BR-08, NFR-01, NFR-06 (D-07)
**เวอร์ชัน:** 1.2 | **วันที่แก้ล่าสุด:** 2026-11-29
**ผู้เขียน contract:** atiwit | **ผู้ review contract:** Alongkron1234
**ผู้ implement:** Alongkron1234 | **ผู้ review PR:** atiwit (สลับคนเขียน/implement ตาม `plan.md` §6)

---

## 1. Feature SDS

### พฤติกรรมและ Workflow

ระบบคำนวณ **streak ปัจจุบัน** และ **streak ยาวที่สุด** ของเป้าหมายแต่ละอัน (FR-14) โดย streak คือจำนวนวันติดกันที่มี entry ใน goal นั้น เนื่องจาก entry มีค่าอย่างน้อย 1 นาที (D-07, BR-02) และมีได้ไม่เกิน 1 entry ต่อวัน (BR-01) การมี entry ในวันใดจึงหมายถึงวันนั้นอ่านหนังสือแล้ว

streak คำนวณจากข้อมูล entry ปัจจุบันทุกครั้งที่อ่าน ไม่เก็บไว้ในฐานข้อมูล ผลจึงเปลี่ยนตามทันทีเมื่อบันทึก แก้ หรือลบ entry (F-05, F-11) แบบเดียวกับ progress (BR-06)

ใช้ middleware จาก F-02 แบบเดียวกับ `GET /api/goals/:id/progress`: `requireAuth` → `requireRole('participant')` → `ownedBy(goalOwner)`

Workflow ฝั่ง UI (ดู §2 UI):
1. Participant เปิดหน้ารายละเอียด goal ของตนเอง
2. การ์ด "Overall Progress" แสดง "Current streak" และ "Longest streak" เป็นจำนวนวัน
3. หลังบันทึก แก้ หรือลบ entry ในหน้านี้ ค่า streak อัปเดตตามโดยไม่ต้อง reload

### กฎและการตัดสินใจ (ขอให้ reviewer ยืนยัน)

| # | การตัดสินใจ | เหตุผล |
|---|---|---|
| S-1 | **ขอบเขตของ streak คือต่อ goal** นับเฉพาะ entry ของ goal ตาม URL ไม่รวม goal อื่นของผู้ใช้คนเดียวกัน | entry ผูกกับ goal (schema เดิม) และหน้าจอที่แสดงคือหน้ารายละเอียด goal |
| S-2 | **วันติดกัน** หมายถึงวันตามปฏิทิน Asia/Bangkok ที่ต่อกันจริง (ข้ามเดือน ข้ามปี และ 29 ก.พ. ต้องนับถูก) ไม่ดูจำนวนนาทีและไม่ดูยอดเป้าหมายรายวัน | FR-14 นิยามว่า "จำนวนวันติดกันที่มี entry"; ไม่มียอดขั้นต่ำรายวันใน SRS |
| S-3 | **streak ยาวที่สุด** = ความยาวสูงสุดของช่วงวันติดกันใน entry ทั้งหมดของ goal ไม่มี entry → 0 | ตรงตาม FR-14 |
| S-4 | **streak ปัจจุบัน** (goal active): ถ้ามี entry **วันนี้** นับย้อนจากวันนี้; ถ้าไม่มีแต่มี entry **เมื่อวาน** นับย้อนจากเมื่อวาน; นอกนั้น = 0 | วันนี้ยังไม่จบ ผู้ใช้ที่อ่านทุกวันแต่ยังไม่ได้บันทึกวันนี้ไม่ควรเห็น streak เป็น 0 ตอนเช้า |
| S-5 | **goal ที่จบแล้ว** (`end_date < วันนี้`, BR-05) → streak ปัจจุบัน = 0 เสมอ ส่วน streak ยาวที่สุดยังคำนวณตามปกติ ตัดสินจาก `end_date` เทียบวันนี้เท่านั้น **ไม่ดูคอลัมน์ `goals.status`** | goal ที่จบแล้วรับ entry ใหม่ไม่ได้ (BR-05, F-11 S-1) จึงไม่มี streak ที่ "ต่อได้" อีก; โค้ดเดิม (`routes/goals.js`, `routes/entries.js`) ก็คำนวณสถานะจาก `end_date` ตอนอ่าน ส่วนคอลัมน์ `status` ถูกอัปเดตทีหลังจึงอาจยังเป็น `active` ได้ชั่วคราว |
| S-6 | goal ที่ยังไม่เริ่ม (`start_date > วันนี้`) ไม่มี entry ได้ (BR-03) จึงได้ 0 และ 0 ตาม S-3, S-4 โดยไม่ต้องมีกรณีพิเศษ | ลดจำนวนกรณีในโค้ด |
| S-7 | ตรรกะอยู่ในฟังก์ชันบริสุทธิ์ `computeStreak(dates, today, endDate)` ใน `src/lib/streak.js` รับสตริง `YYYY-MM-DD` ไม่ขึ้นกับลำดับของ `dates` และไม่ใช้ `Date` ที่ผูกเขตเวลาเครื่อง | เทสต์ขอบเขต (ข้ามเดือน/ปี) ได้ด้วย unit test โดยกำหนด `today` เอง |
| S-8 | "วันนี้" ใน route ใช้ `todayBangkok()` จาก `src/lib/dates.js` ส่วนเทสต์ใช้ `todayBkk()` และ `addDays()` จาก `helpers/fixtures.js` | แบบเดียวกับ F-11 S-10 |
| S-9 | **endpoint ใหม่แยก** `GET /api/goals/:id/streak` ไม่เพิ่ม field ใน `/progress` | ไม่เปลี่ยน response ของ F-06 ที่เทสต์เดิมตรวจรูปแบบไว้ (regression) |
| S-10 | สำเร็จ → **200** `{ "streak": { "current_days": n, "longest_days": n } }` ค่าเป็นจำนวนเต็ม JSON และไม่มี field อื่น | NFR-06: ไม่ส่ง `goal_id`, `user_id` หรือรายการวันที่ |
| S-11 | PM → **403**; Participant เรียก goal ของคนอื่น → **404**; `:id` ไม่ใช่จำนวนเต็มบวกหรือไม่มีอยู่ → **404**; ไม่ login → **401** ลำดับ 401 → 403 → 404 | BR-08, NFR-01 แบบเดียวกับ progress |
| S-12 | UI แสดงเป็น "N days" และ "1 day" เมื่อค่าเป็น 1 (UI ของแอปเป็นภาษาอังกฤษทั้งแอป); ถ้าโหลด streak ไม่สำเร็จ หน้ายังแสดง progress และ entry ได้ตามปกติ และแสดง "–" แทนค่า streak | streak เป็นข้อมูลเสริม ไม่ควรทำให้หน้าหลักใช้ไม่ได้ |

### Dependencies

F-05 (`routes/entries.js`, `goalOwner`), F-06 (รูปแบบ route ของ progress และการ์ดในหน้ารายละเอียด goal), F-11 (แก้/ลบ entry ต้องทำให้ streak เปลี่ยน), F-02 (middleware), `src/lib/dates.js`

### นอกขอบเขต

streak รวมทุก goal ของผู้ใช้, การแจ้งเตือนเมื่อ streak ขาด (F-15 เป็นแค่ตารางเตือน), ยอดขั้นต่ำรายวัน, การเก็บ streak ในฐานข้อมูล, การเพิ่ม endpoint นี้ในสคริปต์ F-12 (ตัดสินใจแยกตามแถว 28 พ.ย. ใน `plan.md` §7)

---

## 2. สเปก API / Data / UI

### API (JSON)

| Method + Path | สิทธิ์ | Request body | สำเร็จ | ล้มเหลว |
|---|---|---|---|---|
| `GET /api/goals/:id/streak` | Participant (เจ้าของ goal) | – | **200** `{ "streak": { "current_days": integer, "longest_days": integer } }` | 401, 403, 404 |

รูปแบบ body ของ error (เหมือน F-05/F-11):

| Status | Body |
|---|---|
| 401 | `{ "error": "Unauthorized" }` |
| 403 | `{ "error": "Forbidden" }` |
| 404 | `{ "error": "Not Found" }` |

ไม่มี SQL, stack trace หรือข้อความของ library ใน body ทุกกรณี

ตัวอย่าง (วันนี้ = 2026-12-10, goal active, entry วันที่ 12-01, 12-02, 12-03, 12-08, 12-09 ยังไม่บันทึกวันนี้):

```json
{ "streak": { "current_days": 2, "longest_days": 3 } }
```

### Logic

```js
// src/lib/streak.js
// dates: string[] รูปแบบ YYYY-MM-DD (ไม่ซ้ำตาม BR-01, ลำดับใดก็ได้)
// today, endDate: YYYY-MM-DD
// คืน { current_days, longest_days }
function computeStreak(dates, today, endDate) { ... }
```

route ดึง `entry_date` ของ goal ด้วย query เดียว (`SELECT entry_date FROM habit_entries WHERE goal_id = $1`) และ `end_date` ของ goal แล้วเรียก `computeStreak` จำนวน entry ต่อ goal มีไม่เกิน 365 (BR-04) จึงคำนวณในแอปได้

### UI

| ส่วน | รายละเอียด |
|---|---|
| ตำแหน่ง | การ์ด "Overall Progress" ในหน้ารายละเอียด goal ของ Participant เพิ่ม metric 2 ช่องต่อจาก Completed / Target / Progress |
| ป้าย | "Current streak" และ "Longest streak" ค่าเป็น "N days" / "1 day" (S-12) โดยมี `data-testid="current-streak"` และ `data-testid="longest-streak"` |
| API client | เพิ่ม `getGoalStreak(goalId)` ใน `frontend/src/api/goals.js` |
| การอัปเดต | โหลดพร้อม progress ตอนเปิดหน้า และโหลดใหม่ทุกจุดที่โหลด progress ใหม่ (หลังบันทึก แก้ ลบ entry และหลังแก้ goal) |
| error | ถ้าเรียก streak ไม่สำเร็จ แสดง "–" ในสองช่องนี้ ส่วนอื่นของหน้าทำงานตามปกติ |

### ผลต่อโครงสร้างโค้ด

| ชั้น | เปลี่ยน? | รายละเอียด |
|---|---|---|
| ฐานข้อมูล | **ไม่เปลี่ยน schema** | ใช้ `habit_entries.entry_date` และ `goals.end_date` เดิม |
| API | เปลี่ยน | เพิ่ม route `GET /:id/streak` ใน `routes/entries.js` |
| Logic | เปลี่ยน | เพิ่ม `src/lib/streak.js` (`computeStreak`) |
| UI | เปลี่ยน | `GoalDetailPage.jsx` และ `api/goals.js` ตามตาราง UI |

---

## 3. Acceptance Criteria

| ID | เงื่อนไข (ผลที่สังเกตได้) | Requirement |
|---|---|---|
| **AC-F13-01** | Participant เรียก `GET /api/goals/:id/streak` ของ goal ตนเอง → 200 และ body เป็น `{ streak: { current_days, longest_days } }` ที่ค่าเป็นจำนวนเต็ม ไม่มี field อื่น | FR-14, NFR-06 |
| **AC-F13-02** | `longest_days` เท่ากับความยาวของช่วงวันติดกันที่ยาวที่สุดใน entry ของ goal และนับข้ามเดือน ข้ามปี และวันที่ 29 ก.พ. ถูกต้อง; ไม่มี entry → 0 | FR-14 |
| **AC-F13-03** | goal active: มี entry วันนี้ → `current_days` นับย้อนจากวันนี้; ไม่มี entry วันนี้แต่มีเมื่อวาน → นับย้อนจากเมื่อวาน; ไม่มีทั้งสองวัน → 0 | FR-14 |
| **AC-F13-04** | goal ที่จบแล้ว → `current_days = 0` และ `longest_days` ยังเป็นค่าตาม AC-F13-02 | FR-14, BR-05 |
| **AC-F13-05** | entry ของ goal อื่น (แม้เป็นของผู้ใช้คนเดียวกัน) ไม่ถูกนับ | FR-14, BR-08 |
| **AC-F13-06** | หลังบันทึก entry วันนี้ (F-05), แก้ minutes (F-11) หรือลบ entry (F-11) การเรียก streak ครั้งถัดไปคืนค่าที่ตรงกับ entry ปัจจุบัน (แก้ minutes ไม่เปลี่ยน streak; ลบ entry กลางช่วงทำให้ช่วงแยก) | FR-14, FR-13 |
| **AC-F13-07** | PM → 403; Participant B เรียก goal ของ A → 404; `:id` ผิดรูปแบบหรือไม่มีอยู่ → 404; ไม่ login → 401; body ของ error ไม่มีข้อมูลภายใน | BR-08, NFR-01, NFR-06 |
| **AC-F13-08** | ใน UI หน้ารายละเอียด goal แสดง Current streak และ Longest streak ตรงกับ API, ใช้ "1 day"/"N days", อัปเดตหลังบันทึกหรือลบ entry โดยไม่ reload และถ้า API streak ล้มเหลว หน้ายังใช้งานได้และแสดง "–" | FR-14 |

---

## 4. Software Test Specification

ไฟล์เทสต์:
- `backend/tests/streak.test.js`: unit ของ `computeStreak`
- `backend/tests/streak-api.test.js`: integration
- เพิ่ม `['get', '/api/goals/1/streak']` ใน `PROTECTED_ENDPOINTS` ของ `backend/tests/rbac.test.js`
- `frontend/src/tests/streak.test.jsx`: UI (Vitest)

สภาพแวดล้อม: ใช้ `helpers/test-env.js` และ `helpers/fixtures.js` (`createUser()`, `loginAs()`, `todayBkk()`, `addDays()`); คำนวณวันที่จาก `todayBkk()` + `addDays()` ไม่ hard-code (ยกเว้น unit test ที่ส่ง `today` เอง); entry ย้อนหลังเกิน 7 วันและการตั้ง `start_date`/`end_date` ทำผ่าน SQL โดยตรง; **ทุก test ใช้ข้อมูลที่ setup ใหม่ของตัวเอง**

เว้นแต่ precondition จะระบุไว้เป็นอย่างอื่น goal active มี `start_date = วันนี้ − 30` และ `end_date = วันนี้ + 30` และ `t` หมายถึงวันนี้

### Unit: `computeStreak(dates, today, endDate)`

| ID Test | AC | Input (`today` = `T`, `endDate` ≥ `T` ยกเว้นระบุ) | Expected `{current_days, longest_days}` |
|---|---|---|---|
| **TEST-F13-01a** | AC-F13-02, 03 | `[]` | `{0, 0}` |
| **TEST-F13-01b** | AC-F13-03 | `[T]` | `{1, 1}` |
| **TEST-F13-01c** | AC-F13-03 | `[T−1]` | `{1, 1}` (S-4) |
| **TEST-F13-01d** | AC-F13-03 | `[T−2]` | `{0, 1}` |
| **TEST-F13-01e** | AC-F13-02, 03 | `[T−6, T−5, T−4, T−1, T]` | `{2, 3}` |
| **TEST-F13-01f** | AC-F13-02, 03 | `[T−3, T−2, T−1]` ส่งแบบลำดับกลับด้าน | `{3, 3}` (S-7: ไม่ขึ้นกับลำดับ) |
| **TEST-F13-01g** | AC-F13-02 | `T = 2027-01-02`; `[2026-12-30, 2026-12-31, 2027-01-01, 2027-01-02]` | `{4, 4}` (ข้ามปี) |
| **TEST-F13-01h** | AC-F13-02 | `T = 2028-03-01`; `[2028-02-28, 2028-02-29, 2028-03-01]` และ `T = 2027-03-01`; `[2027-02-28, 2027-03-01]` | `{3, 3}` และ `{2, 2}` (ปีอธิกสุรทิน) |
| **TEST-F13-01i** | AC-F13-04 | `endDate = T−1`; `[T−3, T−2, T−1]` | `{0, 3}` (S-5) |
| **TEST-F13-01j** | AC-F13-04 | `endDate = T`; `[T−1, T]` | `{2, 2}` (วันสิ้นสุด = วันนี้ ยัง active) |

### API integration

| ID Test | AC | Precondition | Input / Action | Expected |
|---|---|---|---|---|
| **TEST-F13-02** | AC-F13-01 | Participant, goal active มี entry `t−1`, `t` | `GET /api/goals/:id/streak` | 200; body `toEqual({ streak: { current_days: 2, longest_days: 2 } })` ค่าเป็น number |
| **TEST-F13-03** | AC-F13-02, 03 | entries `t−12, t−11, t−10, t−9` (SQL) และ `t−2, t−1` | GET streak | `{ current_days: 2, longest_days: 4 }` |
| **TEST-F13-04** | AC-F13-03 | entries `t−3` และ `t−2` (ไม่มี `t−1`, `t`) | GET streak | `{ current_days: 0, longest_days: 2 }` |
| **TEST-F13-05** | AC-F13-02, 03 | goal ไม่มี entry | GET streak | `{ current_days: 0, longest_days: 0 }` |
| **TEST-F13-06** | AC-F13-04 | goal `end_date = t−1` (SQL) entries `t−3, t−2, t−1` | GET streak | `{ current_days: 0, longest_days: 3 }` |
| **TEST-F13-07** | AC-F13-05 | ผู้ใช้เดียวกันมี goalX (entries `t−1`, `t`) และ goalY จากอีก template (entries `t−4, t−3, t−2`) | GET streak ของ goalX | `{ current_days: 2, longest_days: 2 }` |
| **TEST-F13-08a** | AC-F13-06 | entries `t−2, t−1` | `POST` entry วันนี้ แล้ว GET streak | `{ current_days: 3, longest_days: 3 }` |
| **TEST-F13-08b** | AC-F13-06 | entries `t−2, t−1, t` | `PATCH` minutes ของ `t−1` แล้ว GET streak; จากนั้น `DELETE` entry `t−1` แล้ว GET streak | หลัง PATCH `{3, 3}`; หลัง DELETE `{1, 1}` |
| **TEST-F13-09a** | AC-F13-07 | PM login | GET streak ของ goal ใดๆ | 403 `{ error: "Forbidden" }` |
| **TEST-F13-09b** | AC-F13-07 | Participant B, goal ของ A | GET streak | 404 `{ error: "Not Found" }` |
| **TEST-F13-09c** | AC-F13-07 | Participant | `:id` = "abc", 0, -1, 999999999, 1234567890 (10 หลัก) | 404 ทุกกรณี และไม่เป็น 500 (loader `goalOwner` รับเฉพาะ 1–9 หลัก) |
| **TEST-F13-09d** | AC-F13-07 | ไม่ login / cookie ปลอม | GET streak | 401 (ผ่าน `PROTECTED_ENDPOINTS` ของ `rbac.test.js`) |

### UI

| ID Test | AC | Level | Precondition | Input / Action | Expected |
|---|---|---|---|---|---|
| **TEST-F13-10a** | AC-F13-08 | UI (Vitest, mock API) | mock streak `{current_days: 1, longest_days: 5}` | render หน้ารายละเอียด goal | `current-streak` = "1 day", `longest-streak` = "5 days" |
| **TEST-F13-10b** | AC-F13-08 | UI (Vitest, mock API) | mock streak ครั้งแรก `{0, 2}` ครั้งถัดไป `{1, 2}` | บันทึก entry ผ่านฟอร์ม | ค่าเปลี่ยนเป็น "1 day" โดยไม่ reload; มีการเรียก `getGoalStreak` ซ้ำ |
| **TEST-F13-10c** | AC-F13-08 | UI (Vitest, mock API) | mock streak reject (500) | render หน้า | ทั้งสองช่องแสดง "–"; progress และรายการ entry ยังแสดง |
| **TEST-F13-11** | AC-F13-08 | UI (manual demo พร้อม screenshot) | Participant, goal active มี entry `t−2, t−1` | เปิดหน้า → บันทึก entry วันนี้ → ลบ entry `t−1` | ก่อนบันทึก "2 days"; หลังบันทึก "3 days"; หลังลบ Current "1 day" Longest "1 day" (ลบ `t−1` กลางช่วงทำให้เหลือ `t−2` กับ `t` ที่ไม่ต่อกัน); ตรงกับ API |

---

## 5. Definition of Done และหลักฐาน

- [x] contract นี้ผ่าน review ของ Alongkron1234 และ commit ก่อนโค้ดและเทสต์ (commit แยก) — v1.0 `423d25a` (merge ใน PR #53 `04b0750`)
- [x] เทสต์ทุกข้อใน §4 (ยกเว้น TEST-F13-11) เขียนก่อนโค้ด และบันทึกผลรันที่ **fail** พร้อม commit — `6ad8ae1`; backend ผลรัน `evidence/F-13-red-run.txt` (21 failed / 363 passed; TEST-F13-09b/09c ผ่านตั้งแต่ RED เพราะ route ที่ไม่มีตอบ 404 อยู่แล้ว), UI `evidence/F-13-ui-red-run.txt` (4 failed / 46 passed)
- [x] โค้ดครบตาม §2 และ `npm test` ผ่านทุกเทสต์ทั้ง backend และ frontend — backend `155ba08`, ผลรัน `evidence/F-13-green-run.txt` (384 passed / 0 failed / 0 skipped); UI `ebc9481`, ผลรัน `evidence/F-13-ui-green-run.txt` (frontend 50 passed / 0 failed) และ `npm run build` ผ่าน
- [x] TEST-F13-11 รันบน candidate แล้ว พร้อม screenshot ที่ระบุ version — `ebc9481`: `evidence/F-13-ui-1-before-ebc9481.png`, `F-13-ui-2-recorded-today-ebc9481.png`, `F-13-ui-3-deleted-middle-ebc9481.png`
- [x] **ทั้ง test suite** ยังผ่าน (regression ของ Sprint 1–2 โดยเฉพาะ F-06 progress และ F-11: backend 384 / frontend 50) และ endpoint ใหม่อยู่ใน `PROTECTED_ENDPOINTS`
- [x] response ไม่มี `goal_id`, `user_id` หรือ secret; error ไม่มี SQL/stack (TEST-F13-02 ตรวจ body ด้วย `toEqual`, TEST-F13-09a/b/c ตรวจ body ของ error)
- [x] `docs/traceability.md` อัปเดตแถว FR-14 ด้วย AC/TEST, ผลรัน และ commit SHA
- [ ] PR เข้า `sprint-3-staging` ผ่าน review จากเพื่อน
- [ ] merge เข้า `main` อยู่ใน release Sprint 3 และปิด Issue ของ F-13 แล้ว

---

## 6. ประวัติการเปลี่ยนแปลง Contract

| วันที่ | เวอร์ชัน | การเปลี่ยนแปลง | เหตุผล |
|---|---|---|---|
| 2026-11-29 | 1.0 | สร้างร่าง | ก่อนเริ่ม implement (Deliverable 2: F-13 ต้อง implement และเทสต์แล้ว) |
| 2026-11-29 | 1.1 | (1) header: ใส่ Issue #54 และ branch ของงาน implement; (2) S-5 ระบุว่า "จบแล้ว" ตัดสินจาก `end_date` ไม่ดู `goals.status`; (3) TEST-F13-09c เพิ่ม `:id` 10 หลัก | ผล review contract v1.0 (PR #53) และตรวจกับโค้ดจริง ไม่เปลี่ยนพฤติกรรมของ API |
| 2026-11-29 | 1.2 | TEST-F13-11: ค่าที่คาดหลังลบ entry `t−1` แก้จาก Longest "2 days" เป็น "1 day" | ระหว่างทดสอบบนหน้าจอจริง: entry `t−2, t−1, t` ลบ `t−1` แล้วเหลือ `t−2` กับ `t` ที่ไม่ต่อกัน streak ยาวที่สุดจึงเป็น 1 (ตรงกับ TEST-F13-08b ที่คาด `{1, 1}`) ค่าเดิมในตาราง UI คำนวณผิด ไม่ใช่บั๊กของโค้ด |
