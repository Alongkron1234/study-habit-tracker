# Contract: F-14 สรุปและการกรอง (Summary and Filter)

**Sprint:** 3 | **Issue:** (ยังไม่สร้าง) | **Branch:** `feature/f14-summary-filter` (contract); งาน implement ใช้ `feature/f14-summary-filter-impl`
**อ้างอิง SRS:** FR-15, BR-01, BR-05, BR-08, NFR-01, NFR-06
**เวอร์ชัน:** 1.1 | **วันที่แก้ล่าสุด:** 2026-11-29
**ผู้เขียน contract:** atiwit | **ผู้ review contract:** Alongkron1234
**ผู้ implement:** Alongkron1234 | **ผู้ review PR:** atiwit (สลับคนเขียน/implement ตาม `plan.md` §6)

---

## 1. Feature SDS

### พฤติกรรมและ Workflow

Participant ดูสรุปของเป้าหมายตนเอง ได้แก่ ยอดนาทีรายสัปดาห์ จำนวนวันที่บันทึก และสถานะเป้าหมาย พร้อมกรองตามช่วงวันที่ (FR-15) สรุปคำนวณจาก entry ปัจจุบันทุกครั้งที่อ่าน ไม่เก็บในฐานข้อมูล ผลจึงเปลี่ยนตามทันทีเมื่อบันทึก แก้ หรือลบ entry (F-05, F-11) แบบเดียวกับ progress (F-06) และ streak (F-13)

ใช้ middleware จาก F-02 แบบเดียวกับ `GET /api/goals/:id/progress` และ `/streak`: `requireAuth` → `requireRole('participant')` → `ownedBy(goalOwner)` แล้วจึงตรวจ query

Workflow ฝั่ง UI (ดู §2 UI):
1. Participant เปิดหน้ารายละเอียด goal ของตนเอง
2. การ์ด "Summary" แสดงสรุปของช่วงเริ่มต้น (S-6) พร้อมช่อง "From" / "To" ที่กรอกค่าช่วงที่ใช้อยู่ไว้แล้ว
3. เปลี่ยนวันที่แล้วกด "Apply" → เรียก API ด้วย `from`/`to` → แสดงสรุปของช่วงใหม่; ผิดพลาด (400) แสดงข้อความใต้ช่องที่ผิด
4. กด "Reset" → กลับไปใช้ช่วงเริ่มต้น
5. หลังบันทึก แก้ หรือลบ entry สรุปโหลดใหม่โดยคงช่วงที่กรองอยู่

### กฎและการตัดสินใจ (ขอให้ reviewer ยืนยัน)

| # | การตัดสินใจ | เหตุผล |
|---|---|---|
| S-1 | **ขอบเขตของสรุปคือต่อ goal** นับเฉพาะ entry ของ goal ตาม URL | สอดคล้องกับ F-13 S-1 และหน้ารายละเอียด goal; entry ผูกกับ goal |
| S-2 | **สัปดาห์เริ่มวันจันทร์และจบวันอาทิตย์** (ISO) ตามปฏิทิน Asia/Bangkok แต่ละสัปดาห์ระบุด้วย `week_start` = วันจันทร์ของสัปดาห์นั้น | ตรงกับ F-15 S-2 (1 = Monday); ไม่ขึ้นกับ locale ของเบราว์เซอร์ |
| S-3 | `weeks` มี **ทุกสัปดาห์ที่คาบเกี่ยวกับช่วง `[from, to]`** เรียงจากเก่าไปใหม่ สัปดาห์ที่ไม่มี entry แสดงเป็น 0; สัปดาห์แรกและสุดท้ายที่ถูกช่วงตัด ยังใช้ `week_start` เป็นวันจันทร์ แต่นับเฉพาะ entry ภายใน `[from, to]` | client วาดตาราง/กราฟได้โดยไม่ต้องเติมช่องว่างเอง; ผลรวมทุกสัปดาห์เท่ากับยอดรวมของช่วงเสมอ |
| S-4 | **จำนวนวันที่บันทึก** (`days_recorded`) = จำนวน entry ในช่วง เพราะ 1 entry ต่อวัน (BR-01); `total_minutes` = ผลรวม `minutes` ของ entry ในช่วง ช่วงรวมวันปลายทั้งสอง | ตรงกับ FR-15 ไม่ต้องนับ distinct |
| S-5 | **สถานะเป้าหมาย** (`status`) = `"ended"` ถ้า `end_date < วันนี้` ไม่เช่นนั้น `"active"` ตัดสินจาก `end_date` ไม่ดูคอลัมน์ `goals.status` และ **ไม่ขึ้นกับช่วงที่กรอง** | ตรงกับ `SELECT_GOAL` ใน `goals.js` และ F-13 S-5 (v1.1) |
| S-6 | **ช่วงเริ่มต้น** เมื่อไม่ส่ง query: `from = start_date`, `to = min(end_date, วันนี้)`; ถ้า goal ยังไม่เริ่ม (`to < from`) ให้ `to = from`; ส่งมาแค่ตัวเดียว อีกตัวใช้ค่าเริ่มต้นนี้ | ไม่มี entry ในอนาคต (BR-03) จึงไม่แสดงสัปดาห์อนาคตที่ว่างเปล่า |
| S-7 | `from`/`to` ต้องเป็นสตริงวันที่จริงรูปแบบ `YYYY-MM-DD` (ใช้ `isValidDate`) ไม่เช่นนั้น → **400** `fields.<from|to> = "invalid date"` (รวมกรณีส่งซ้ำ `?from=a&from=b` ซึ่ง Express ให้เป็น array) | รูปแบบเดียวกับวันที่ใน F-04/F-05 |
| S-8 | `from > to` (หลังเติมค่าเริ่มต้น) → **400** `fields.to = "before from"` | ช่วงกลับด้านไม่มีความหมาย |
| S-9 | ช่วงยาวเกิน **366 วัน** (นับรวมปลาย) → **400** `fields.to = "range too long"`; ช่วงไม่จำเป็นต้องอยู่ในช่วงของ goal (นอกช่วง goal ไม่มี entry จึงได้ 0) | goal ยาวได้ไม่เกิน 365 วัน (BR-04) จึงครอบคลุมทั้ง goal; จำกัดขนาด `weeks` (ไม่เกิน 54 แถว) |
| S-10 | รายงาน **ทุก field ที่ผิดพร้อมกัน**; ถ้า `from` หรือ `to` เป็น `"invalid date"` ไม่ตรวจ S-8/S-9; query อื่นที่ไม่รู้จักไม่สนใจ | แบบเดียวกับ F-11 S-13 |
| S-11 | สำเร็จ → **200** `{ "summary": { from, to, status, days_recorded, total_minutes, weeks: [ { week_start, days_recorded, total_minutes } ] } }` โดย `from`/`to` เป็นช่วงที่ใช้จริง (หลังเติมค่าเริ่มต้น) ตัวเลขเป็นจำนวนเต็ม JSON และไม่มี field อื่น | client แสดงช่วงที่ใช้ได้โดยไม่ต้องคำนวณค่าเริ่มต้นเอง; NFR-06 ไม่ส่ง `goal_id`, `user_id` หรือรายการ entry |
| S-12 | ลำดับการตอบ: 401 → 403 → 404 → 400; PM → **403**; goal ของคนอื่น / `:id` ผิดรูปแบบหรือไม่มีอยู่ → **404** | BR-08, NFR-01 แบบเดียวกับ progress/streak; ไม่บอกผลตรวจ query ของ goal ที่ไม่ใช่ของตน |
| S-13 | ตรรกะอยู่ในฟังก์ชันบริสุทธิ์ใน `src/lib/summary.js`: `resolveRange(query, goal, today)` (S-6 ถึง S-10) และ `summarize(entries, from, to)` (S-2 ถึง S-4) รับสตริง `YYYY-MM-DD` ไม่ใช้ `Date` ที่ผูกเขตเวลาเครื่อง | เทสต์ขอบเขต (ข้ามสัปดาห์/ปี) ด้วย unit test ได้ |
| S-14 | "วันนี้" ใช้ `todayBangkok()`; เทสต์ใช้ `todayBkk()` และ `addDays()` จาก `helpers/fixtures.js` | แบบเดียวกับ F-13 S-8 |
| S-15 | UI ข้อความเป็นภาษาอังกฤษ; ถ้าโหลดสรุปไม่สำเร็จ (ไม่ใช่ 400) การ์ดแสดง "Summary is unavailable." ส่วนอื่นของหน้าทำงานตามปกติ | แบบเดียวกับ F-13 S-12: ข้อมูลเสริมไม่ทำให้หน้าหลักใช้ไม่ได้ |
| S-16 | ข้อความ 400 ใน UI **แปลผ่าน `friendlyFieldError` ใน `frontend/src/lib/messages.js`** ไม่แสดงค่า `fields` ของ backend ตรงๆ โดยเพิ่ม 3 ข้อความ: `"invalid date"` → "Choose a valid date.", `"before from"` → "End date must be on or after the start date.", `"range too long"` → "The date range can be at most 366 days." (backend ยังตอบข้อความเดิมตาม S-7 ถึง S-9) | แบบเดียวกับ feature อื่นที่แปลข้อความใน `messages.js`; ผู้ใช้ไม่ควรเห็นข้อความภายในอย่าง "before from" |

### Dependencies

F-05/F-11 (entry ที่นำมาสรุป), F-06 (รูปแบบ route และหน้ารายละเอียด goal), F-13 (รูปแบบการคำนวณจาก entry และการโหลดซ้ำใน UI), F-02 (middleware), `src/lib/dates.js` (`todayBangkok`, `isValidDate`, `daysInclusive`)

### นอกขอบเขต

สรุปรวมทุก goal ของผู้ใช้, กรองรายการ entry ใน `GET /api/goals/:id/entries`, กราฟ, ส่งออกไฟล์, สรุปรายเดือน, เพิ่ม endpoint นี้ในสคริปต์ F-12

---

## 2. สเปก API / Data / UI

### API (JSON)

| Method + Path | สิทธิ์ | Query | สำเร็จ | ล้มเหลว |
|---|---|---|---|---|
| `GET /api/goals/:id/summary` | Participant (เจ้าของ goal) | `from`, `to` (ไม่บังคับ, `YYYY-MM-DD`) | **200** ตาม S-11 | 400, 401, 403, 404 |

รูปแบบ body ของ error (เหมือน F-11/F-13):

| Status | Body |
|---|---|
| 400 | `{ "error": "Bad Request", "fields": { "<from\|to>": "<ข้อความคงที่>" } }` |
| 401 | `{ "error": "Unauthorized" }` |
| 403 | `{ "error": "Forbidden" }` |
| 404 | `{ "error": "Not Found" }` |

ข้อความใน `fields` (ค่าคงที่): `"invalid date"` (S-7), `"before from"` (S-8), `"range too long"` (S-9) ไม่มี SQL, stack trace หรือข้อความของ library ใน body

ตัวอย่าง: goal `2026-01-05` ถึง `2026-03-31` (จบแล้ว) มี entry 01-05 (30), 01-11 (45), 01-12 (60), 01-18 (15), 01-19 (90); `GET /api/goals/:id/summary?from=2026-01-05&to=2026-01-18`

```json
{
  "summary": {
    "from": "2026-01-05",
    "to": "2026-01-18",
    "status": "ended",
    "days_recorded": 4,
    "total_minutes": 150,
    "weeks": [
      { "week_start": "2026-01-05", "days_recorded": 2, "total_minutes": 75 },
      { "week_start": "2026-01-12", "days_recorded": 2, "total_minutes": 75 }
    ]
  }
}
```

### Logic

```js
// src/lib/summary.js
// resolveRange(query, { start_date, end_date }, today)
//   → { ok: true, from, to } | { ok: false, fields }
// summarize(entries /* [{ entry_date, minutes }] */, from, to)
//   → { days_recorded, total_minutes, weeks: [{ week_start, days_recorded, total_minutes }] }
```

route: ตรวจสิทธิ์ → ดึง `start_date`, `end_date` ของ goal → `resolveRange` (400 ถ้าไม่ผ่าน) → ดึง entry ในช่วงด้วย query เดียว (`WHERE goal_id = $1 AND entry_date BETWEEN $2 AND $3`) → `summarize` → ใส่ `status` (S-5)

### UI

| ส่วน | รายละเอียด |
|---|---|
| ตำแหน่ง | การ์ดใหม่ "Summary" ในหน้ารายละเอียด goal ของ Participant ต่อจากการ์ด "Overall Progress" |
| ตัวกรอง | `<input type="date">` "From" และ "To" (กรอกค่า `from`/`to` จาก response ล่าสุด), ปุ่ม "Apply" และ "Reset" |
| ค่าที่แสดง | Status ("Active" / "Ended"), Days recorded, Total minutes (`data-testid="summary-status"`, `"summary-days"`, `"summary-minutes"`) |
| ตารางสัปดาห์ | คอลัมน์ "Week of" (`week_start`), "Days", "Minutes"; ไม่มีสัปดาห์ (ไม่เกิดขึ้นตาม S-3 แต่กันไว้) แสดง "No data in this range." |
| error | 400 → แปล `fields.from` / `fields.to` ด้วย `friendlyFieldError` (S-16) แล้วแสดงใต้ช่องนั้น และคงข้อมูลสรุปเดิมไว้; error อื่น → "Summary is unavailable." (S-15) |
| API client | เพิ่ม `getGoalSummary(goalId, { from, to } = {})` ใน `frontend/src/api/goals.js` (ส่งเฉพาะค่าที่มี) |
| การอัปเดต | โหลดตอนเปิดหน้า และโหลดใหม่ด้วยช่วงเดิมทุกจุดที่โหลด progress/streak ใหม่ (หลังบันทึก แก้ ลบ entry และหลังแก้ goal) |

### ผลต่อโครงสร้างโค้ด

| ชั้น | เปลี่ยน? | รายละเอียด |
|---|---|---|
| ฐานข้อมูล | **ไม่เปลี่ยน schema** | ใช้ `habit_entries` และ `goals` เดิม (มี index ของ `(goal_id, entry_date)` จาก `uq_habit_entries_goal_date`) |
| API | เปลี่ยน | เพิ่ม route `GET /:id/summary` ใน `routes/entries.js` |
| Logic | เปลี่ยน | เพิ่ม `src/lib/summary.js` (`resolveRange`, `summarize`) |
| UI | เปลี่ยน | `GoalDetailPage.jsx` และ `api/goals.js` ตามตาราง UI; เพิ่ม 3 ข้อความใน `FRIENDLY` ของ `lib/messages.js` (S-16) |

---

## 3. Acceptance Criteria

| ID | เงื่อนไข (ผลที่สังเกตได้) | Requirement |
|---|---|---|
| **AC-F14-01** | Participant เรียก `GET /api/goals/:id/summary` ของ goal ตนเองโดยไม่ส่ง query → 200, body ตรงรูปแบบ S-11 ไม่มี field อื่น และ `from`/`to` เป็นช่วงเริ่มต้นตาม S-6 | FR-15, NFR-06 |
| **AC-F14-02** | ส่ง `from`/`to` → นับเฉพาะ entry ที่ `from ≤ entry_date ≤ to` (รวมปลายทั้งสอง); `days_recorded` = จำนวน entry, `total_minutes` = ผลรวม | FR-15, BR-01 |
| **AC-F14-03** | `weeks` มีทุกสัปดาห์ (จันทร์–อาทิตย์) ที่คาบเกี่ยวกับช่วง เรียงเก่าไปใหม่ สัปดาห์ว่างเป็น 0 นับข้ามปีถูกต้อง และผลรวมของทุกสัปดาห์เท่ากับยอดรวมของช่วง | FR-15 |
| **AC-F14-04** | `status` เป็น `"active"` เมื่อ `end_date ≥ วันนี้` และ `"ended"` เมื่อ `end_date < วันนี้` ไม่ว่าช่วงที่กรองเป็นอะไร | FR-15, BR-05 |
| **AC-F14-05** | `from`/`to` ไม่ใช่วันที่จริง → 400 `"invalid date"`; `from > to` → 400 `fields.to = "before from"`; ช่วงเกิน 366 วัน → 400 `fields.to = "range too long"`; ช่วงพอดี 366 วันและ `from = to` → 200; ผิดหลาย field รายงานครบ | FR-15, NFR-06 |
| **AC-F14-06** | entry ของ goal อื่น (แม้เป็นของผู้ใช้คนเดียวกัน) ไม่ถูกนับ | FR-15, BR-08 |
| **AC-F14-07** | หลังบันทึก แก้ minutes หรือลบ entry การเรียกสรุปครั้งถัดไปคืนค่าที่ตรงกับ entry ปัจจุบัน | FR-15, FR-13 |
| **AC-F14-08** | PM → 403; Participant B เรียก goal ของ A → 404 (แม้ query ผิด); `:id` ผิดรูปแบบหรือไม่มีอยู่ → 404; ไม่ login → 401 | BR-08, NFR-01 |
| **AC-F14-09** | ใน UI หน้ารายละเอียด goal แสดงสถานะ จำนวนวัน ยอดนาที และตารางรายสัปดาห์ตรงกับ API; กรองช่วงแล้วค่าเปลี่ยนตาม, Reset กลับช่วงเริ่มต้น, ช่วงผิดแสดงข้อความภาษาอังกฤษที่แปลแล้วตาม S-16 ใต้ช่อง และ API ล้มเหลวไม่ทำให้หน้าใช้ไม่ได้ | FR-15 |

---

## 4. Software Test Specification

ไฟล์เทสต์:
- `backend/tests/summary.test.js`: unit ของ `resolveRange` และ `summarize`
- `backend/tests/summary-api.test.js`: integration
- เพิ่ม `['get', '/api/goals/1/summary']` ใน `PROTECTED_ENDPOINTS` ของ `backend/tests/rbac.test.js`
- `frontend/src/tests/summary.test.jsx`: UI (Vitest)
- เพิ่มเคสใน `frontend/src/tests/messages.test.js`: ข้อความของ S-16

สภาพแวดล้อม: ใช้ `helpers/test-env.js` และ `helpers/fixtures.js` (`createUser()`, `loginAs()`, `todayBkk()`, `addDays()`); entry ย้อนหลังเกิน 7 วัน entry ที่วันที่ตายตัว และการตั้ง `start_date`/`end_date` ทำผ่าน SQL โดยตรง; **ทุก test ใช้ข้อมูลที่ setup ใหม่ของตัวเอง**

เว้นแต่ precondition จะระบุไว้เป็นอย่างอื่น goal active มี `start_date = วันนี้ − 30` และ `end_date = วันนี้ + 30` และ `t` หมายถึงวันนี้

### Unit: `summarize(entries, from, to)`

| ID Test | AC | Input | Expected |
|---|---|---|---|
| **TEST-F14-01a** | AC-F14-02, 03 | `from = 2026-11-25` (พุธ), `to = 2026-12-08` (อังคาร); entries 11-24 (5), 11-25 (30), 11-29 (40), 11-30 (20), 12-08 (10), 12-09 (7) | `days_recorded = 4`, `total_minutes = 100`; `weeks` = `[{2026-11-23, 2, 70}, {2026-11-30, 1, 20}, {2026-12-07, 1, 10}]` (11-24 และ 12-09 อยู่นอกช่วง) |
| **TEST-F14-01b** | AC-F14-03 | `from = 2026-11-23`, `to = 2026-12-06`; entries `[]` | `{0, 0}` และ `weeks` = `[{2026-11-23, 0, 0}, {2026-11-30, 0, 0}]` |
| **TEST-F14-01c** | AC-F14-03 | `from = 2026-12-28` (จันทร์), `to = 2027-01-03` (อาทิตย์); entries 12-31 (30), 01-01 (40) | `weeks` = `[{2026-12-28, 2, 70}]` (สัปดาห์เดียวข้ามปี) |
| **TEST-F14-01d** | AC-F14-03 | `from = to = 2026-11-29` (อาทิตย์); entry 11-29 (25) | `weeks` = `[{2026-11-23, 1, 25}]` |
| **TEST-F14-01e** | AC-F14-03 | ส่ง entries ของ 01a แบบลำดับสลับ | ผลเท่ากับ 01a (ไม่ขึ้นกับลำดับ) |

### Unit: `resolveRange(query, goal, today)`

ใช้ `goal = { start_date: '2026-11-01', end_date: '2026-12-31' }` และ `today = '2026-11-29'` เว้นแต่ระบุ

| ID Test | AC | Input | Expected |
|---|---|---|---|
| **TEST-F14-02a** | AC-F14-01 | `{}` | `{ ok, from: 2026-11-01, to: 2026-11-29 }` |
| **TEST-F14-02b** | AC-F14-01 | `{}` กับ goal จบแล้ว `end_date = 2026-11-20` | `to = 2026-11-20` |
| **TEST-F14-02c** | AC-F14-01 | `{}` กับ goal ยังไม่เริ่ม `start_date = 2026-12-01` | `from = to = 2026-12-01` |
| **TEST-F14-02d** | AC-F14-01 | `{ from: '2026-11-10' }` และ `{ to: '2026-11-15' }` | `{2026-11-10, 2026-11-29}` และ `{2026-11-01, 2026-11-15}` |
| **TEST-F14-02e** | AC-F14-05 | `from` = `'2026-02-30'`, `'2026/11/01'`, `'abc'`, `['2026-11-01', '2026-11-02']` | ทุกกรณี `fields.from = "invalid date"` |
| **TEST-F14-02f** | AC-F14-05 | `{ from: '2026-11-20', to: '2026-11-19' }` | `fields.to = "before from"` |
| **TEST-F14-02g** | AC-F14-05 | `{ from: '2026-01-01', to: '2027-01-01' }` (366 วัน) และ `to: '2027-01-02'` (367 วัน) | ok และ `fields.to = "range too long"` |
| **TEST-F14-02h** | AC-F14-05 | `{ from: 'x', to: 'y' }` | มีทั้ง `fields.from` และ `fields.to` = `"invalid date"` (ไม่มี "before from") |

### API integration

| ID Test | AC | Precondition | Input / Action | Expected |
|---|---|---|---|---|
| **TEST-F14-03** | AC-F14-01 | goal active `start_date = t−10`; entries `t−2` (30), `t` (45) | `GET /api/goals/:id/summary` | 200; `from = t−10`, `to = t`, `status = "active"`, `days_recorded = 2`, `total_minutes = 75`; ผลรวม `weeks` = 75; key ของ `summary` และของแต่ละ week ตรงตาม S-11 พอดี |
| **TEST-F14-04** | AC-F14-02, 03, 04 | goal `start_date = 2026-01-05`, `end_date = 2026-03-31` (SQL); entries 01-05 (30), 01-11 (45), 01-12 (60), 01-18 (15), 01-19 (90) | `?from=2026-01-05&to=2026-01-18` | body ตรงกับตัวอย่างใน §2 ทุกค่า |
| **TEST-F14-05** | AC-F14-04 | ผู้ใช้คนเดียวมี 2 goal จาก **คนละ template**: goalA active `end_date = t`; goalB insert ผ่าน SQL ด้วย `start_date = t−10`, `end_date = t−1` และ `status = 'ended'` (ไม่ชน `uq_goals_active`) | GET summary ของทั้งสอง ด้วย `?from=<start_date>&to=<start_date>` | `"active"` และ `"ended"` ตามลำดับ |
| **TEST-F14-06** | AC-F14-05 | goal active | `?from=2026-02-30`; `?from=t&to=t−1`; `?from=t−366&to=t` (367 วัน); `?from=x&to=y` | 400 พร้อม `fields` ตาม S-7 ถึง S-10 ทุกกรณี; body ไม่มี field อื่นนอกจาก `error`, `fields` |
| **TEST-F14-07** | AC-F14-06 | ผู้ใช้เดียวกันมี goalX (entry `t` 30) และ goalY จากอีก template (entry `t` 60, `t−1` 20) | GET summary ของ goalX | `days_recorded = 1`, `total_minutes = 30` |
| **TEST-F14-08** | AC-F14-07 | entries `t−1` (30), `t` (45) | `PATCH` entry `t` เป็น 60 → GET; `DELETE` entry `t−1` → GET | `{2, 90}` แล้ว `{1, 60}` (`days_recorded`, `total_minutes`) |
| **TEST-F14-09a** | AC-F14-08 | PM login | GET summary ของ goal ใดๆ | 403 `{ error: "Forbidden" }` |
| **TEST-F14-09b** | AC-F14-08 | Participant B, goal ของ A | GET summary ทั้งแบบไม่มี query และ `?from=x` | 404 `{ error: "Not Found" }` ทั้งสองกรณี (S-12) |
| **TEST-F14-09c** | AC-F14-08 | Participant | `:id` = "abc", 0, -1, 999999999, 1234567890 | 404 ทุกกรณี |
| **TEST-F14-09d** | AC-F14-08 | ไม่ login / cookie ปลอม | GET summary | 401 (ผ่าน `PROTECTED_ENDPOINTS` ของ `rbac.test.js`) |

### UI

| ID Test | AC | Level | Precondition | Input / Action | Expected |
|---|---|---|---|---|---|
| **TEST-F14-10a** | AC-F14-09 | UI (Vitest, mock API) | mock summary ตามตัวอย่าง §2 | render หน้ารายละเอียด goal | status "Ended", days 4, minutes 150, ตาราง 2 แถว; ช่อง From/To = 2026-01-05 / 2026-01-18 |
| **TEST-F14-10b** | AC-F14-09 | UI (Vitest, mock API) | เหมือน 10a | เปลี่ยน From เป็น 2026-01-12 แล้วกด Apply; จากนั้นกด Reset | เรียก `getGoalSummary` ด้วย `{from: '2026-01-12', to: '2026-01-18'}` และแสดงค่าใหม่; Reset เรียกโดยไม่มี `from`/`to` |
| **TEST-F14-10c** | AC-F14-09 | UI (Vitest, mock API) | mock ครั้งที่สองตอบ 400 `fields.to = "before from"` | Apply ด้วยช่วงกลับด้าน | ข้อความ "End date must be on or after the start date." ใต้ช่อง To (ไม่แสดง "before from"); ค่าสรุปเดิมยังแสดง |
| **TEST-F14-10d** | AC-F14-09 | UI (Vitest, mock API) | mock summary reject (500) | render หน้า | การ์ดแสดง "Summary is unavailable."; progress และรายการ entry ยังแสดง |
| **TEST-F14-10e** | AC-F14-09 | UI (Vitest, mock API) | กรองช่วงแล้ว | บันทึก entry ผ่านฟอร์ม | เรียก `getGoalSummary` ซ้ำด้วยช่วงเดิม |
| **TEST-F14-10f** | AC-F14-09 | Unit (Vitest) | – | `friendlyFieldError` กับ `"invalid date"` (field `from` และ `to`), `"before from"`, `"range too long"` | ได้ข้อความภาษาอังกฤษตาม S-16 ทุกกรณี |
| **TEST-F14-11** | AC-F14-09 | UI (manual demo พร้อม screenshot) | Participant, goal active มี entry หลายวันในสองสัปดาห์ | เปิดหน้า → กรองให้เหลือสัปดาห์เดียว → ใส่ช่วงกลับด้าน → Reset | ค่าและตารางตรงกับ API ทุกขั้น; ช่วงผิดแสดง "End date must be on or after the start date." |

---

## 5. Definition of Done และหลักฐาน

- [ ] contract นี้ผ่าน review ของ Alongkron1234 และ commit ก่อนโค้ดและเทสต์ (commit แยก)
- [ ] เทสต์ทุกข้อใน §4 (ยกเว้น TEST-F14-11) เขียนก่อนโค้ด และบันทึกผลรันที่ **fail** พร้อม commit — `evidence/F-14-red-run.txt`, `evidence/F-14-ui-red-run.txt`
- [ ] โค้ดครบตาม §2 และ `npm test` ผ่านทุกเทสต์ทั้ง backend และ frontend — `evidence/F-14-green-run.txt`, `evidence/F-14-ui-green-run.txt`
- [ ] TEST-F14-11 รันบน candidate แล้ว พร้อม screenshot ที่ระบุ version
- [ ] **ทั้ง test suite** ยังผ่าน (regression ของ Sprint 1–2 และ F-13) และ endpoint ใหม่อยู่ใน `PROTECTED_ENDPOINTS`
- [ ] response ไม่มี `goal_id`, `user_id` หรือ secret; error ไม่มี SQL/stack
- [ ] `docs/traceability.md` อัปเดตแถว FR-15 ด้วย AC/TEST, ผลรัน และ commit SHA
- [ ] PR เข้า `sprint-3-staging` ผ่าน review จากเพื่อน
- [ ] merge เข้า `main` อยู่ใน release Sprint 3 และปิด Issue ของ F-14 แล้ว

---

## 6. ประวัติการเปลี่ยนแปลง Contract

| วันที่ | เวอร์ชัน | การเปลี่ยนแปลง | เหตุผล |
|---|---|---|---|
| 2026-11-29 | 1.0 | สร้างร่าง | ก่อนเริ่ม implement (Deliverable 2: F-14 ต้องมี contract และเริ่ม implement) |
| 2026-11-29 | 1.1 | (1) TEST-F14-05: precondition ระบุให้ 2 goal ใช้คนละ template และ insert goal ที่จบแล้วด้วย `status = 'ended'`; (2) เพิ่ม S-16: ข้อความ 400 ใน UI แปลผ่าน `messages.js` พร้อมข้อความภาษาอังกฤษ 3 ข้อความ, แก้ตาราง UI, ผลต่อโครงสร้างโค้ด, AC-F14-09, Expected ของ TEST-F14-10c และ TEST-F14-11; (3) เพิ่ม TEST-F14-10f (unit ของข้อความ) | ผล review contract v1.0 (PR #57): goal สองอันของผู้ใช้เดียวกันจาก template เดียวชน `uq_goals_active`; ข้อความ UI ต้องแปลแบบเดียวกับ feature อื่น ไม่เปลี่ยนพฤติกรรมของ API |
