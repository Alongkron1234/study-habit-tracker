# Final UAT re-test (Final Delivery): ชุดเอกสารสำหรับทีมผู้ทดสอบอิสระ

**ผู้ทดสอบ:** ทีม SO (ทีมเดียวกับ Lab 6) | **ผู้เตรียมเอกสาร:** Product Team (@atiwit, @Alongkron1234) | **เวอร์ชันเอกสาร:** 1.0 | **วันที่:** 11 ธ.ค. 2026

> ช่อง **ผลจริง**, **PASS/FAIL**, **ผู้ทดสอบ**, **วันเวลา** และ **หลักฐาน** ต้องกรอกโดยผู้ทดสอบจากการทดสอบจริงเท่านั้น
> Product Team และ AI ไม่กรอกช่องเหล่านี้ (ดู `docs/ai-use-declaration.md`)

> **ผลที่ได้รับ (12 ธ.ค. 2026):** ทีม SO (Krittaphat) ส่งผลกลับเป็นไฟล์ [`SO-UAT-evidence/SO-final-retest-results.md`](SO-UAT-evidence/SO-final-retest-results.md) พร้อมภาพหน้าจอ 45 ไฟล์ในโฟลเดอร์ `SO-UAT-evidence/`
> ทดสอบที่ `v3.0-sprint3` (`main @ d5b63aa`): ส่วน B และ C เมื่อ 2026-12-11 18:05–18:06 +07:00, ส่วน A เมื่อ 2026-12-12 21:10–21:11 +07:00 (ใช้ขั้นตอนจาก workbook Lab 6 = Part A หน้า 4–12 ของรายงาน Lab 6 ที่ส่งใน LEB2) ช่องผลด้านล่าง**คัดลอกจากไฟล์ของผู้ทดสอบตามต้นฉบับ** ไม่ได้แก้ไขเนื้อหา ถ้าข้อความต่างกัน ให้ถือไฟล์ต้นฉบับเป็นหลัก
>
> **วิธีทดสอบ (ผู้ทดสอบเปิดเผย):** รันด้วยสคริปต์ Playwright (Chromium) อัตโนมัติภายใต้การควบคุมของผู้ทดสอบ แถบ URL/เวลาด้านล่างภาพหน้าจอเป็นของสคริปต์จับภาพ ไม่ใช่ส่วนของแอป
>
> | ส่วน | ผล |
> |---|---|
> | A: Lab 6 regression (UAT-01..08) | PASS 8/8 (UAT-07 ผลที่คาดหวังเปลี่ยนตาม CR #60) |
> | B: re-test SO-F01 (#37) | PASS 4/4 |
> | C: เคสใหม่ (UAT-R01..R09) | PASS 9/9 |
> | defect ใหม่ | ไม่มี |
>
> สิทธิ์ข้ามเจ้าของ (BR-08) ตรวจใน UAT-06: `demo_participant2` เปิด `/goals/21` ของ P1 ได้ "Goal not found" ส่วน endpoint ของ Sprint 3 (streak/summary/reminders) ตรวจเฉพาะ 401/403 ใน UAT-R09

## 1. เวอร์ชันที่ทดสอบ

| รายการ | ค่า |
|---|---|
| Release | tag `v3.0-sprint3` → `main @ d5b63aa` (merge PR #69, 11 ธ.ค. 2026) |
| Deploy | GitHub Actions "Deploy demo" run 48715912430 (success, migration `003_goal_reminders` applied) |
| URL | https://study-habit-111716415181.asia-southeast1.run.app |
| Baseline ของ Lab 6 | ทดสอบครั้งก่อนที่ `main @ 2c9ebd7` / `c0fdd71`; SO-F01 re-test ผ่านที่ `main @ 9a3204d` |

ถ้า Product Team แก้ defect หลังจากนี้ จะแจ้ง commit/tag ใหม่ และขอให้ re-test เฉพาะเคสที่กระทบ (§6)

## 2. บัญชีและการเตรียมข้อมูล

| บัญชี | Role | ใช้ในเคส |
|---|---|---|
| `admin_pm` | PM | A, B, UAT-R01, UAT-R09 |
| `demo_participant` | Participant | ทุกเคสของ Participant |
| `demo_participant2` | Participant (P2) | UAT-06 (ownership) — เพิ่ม 12 ธ.ค. ตอนส่ง workbook Lab 6 |

- **รหัสผ่านส่งให้ทางแชตส่วนตัวเท่านั้น** ไม่อยู่ใน repo, PDF หรือภาพหน้าจอ ผู้ทดสอบพิมพ์รหัสผ่านเอง
- ข้อมูลทั้งหมดเป็นข้อมูลสังเคราะห์ สร้าง template / goal / entry ใหม่ได้ตามต้องการ
- เวลาที่ระบบใช้คือเวลาไทย (Asia/Bangkok) "วันนี้" หมายถึงวันตามเวลาไทย
- ทุกภาพหน้าจอขอให้เห็น URL และวันเวลาของเครื่อง ตั้งชื่อไฟล์ `SO-<รหัสเคส>-<ลำดับ>.png`

## 3. ส่วน A: เคส UAT เดิมของ Lab 6 (regression บนเวอร์ชันสุดท้าย)

ใช้ขั้นตอนและผลที่คาดหวังตาม **workbook Lab 6 ฉบับเดิม** ทุกเคส (UAT-01 เป็นต้นไป เพิ่มแถวให้ครบตามจำนวนเคสใน workbook)

| เคส | ขั้นตอน / ผลที่คาดหวัง | ผลจริง | PASS/FAIL | ผู้ทดสอบ | วันเวลา | หลักฐาน |
|---|---|---|---|---|---|---|
| UAT-01 | ตาม workbook Lab 6 | PM สร้าง template `UAT Reading SO-2` (Min 10, Max 120) แสดง `"Template created successfully!"`, การ์ดแสดง `Unit: minutes`, `Range: 10 - 120 mins`, `ACTIVE`; หลัง F5 การ์ดยังอยู่; P1 เห็นใน dropdown `/goals` | PASS | Krittaphat (Team SO) | 2026-12-12 21:10:08 +07:00 | `SO-UAT-01-1.png`, `SO-UAT-01-2.png` |
| UAT-02 | ตาม workbook Lab 6 | P1 ตั้งเป้า `UAT Reading SO-2` Target 300 (Start 2026-12-12, End 2026-12-18) ได้ `goalId=21` (`"Goal created successfully!"`); หน้า `/goals/21` แสดง `Allowed per day: 10–120 mins`; บันทึก 50 นาที แสดง `"Habit entry recorded successfully!"`, Completed 50 mins, Target 300 mins, Progress 16.7%, ตาราง 1 แถว | PASS | Krittaphat (Team SO) | 2026-12-12 21:10:11 +07:00 | `SO-UAT-02-1.png` |
| UAT-03 | ตาม workbook Lab 6 | PM ทดลอง `UAT Bad A` (60/30) แสดง `"Max minutes must be at least the min minutes."`; `UAT Bad B` (0/30), `UAT Bad C` (10/961), ชื่อว่าง เบราว์เซอร์ไม่ส่งฟอร์ม; หลัง F5 ไม่มี `UAT Bad` ถูกสร้าง | PASS | Krittaphat (Team SO) | 2026-12-12 21:10:14 +07:00 | `SO-UAT-03-1.png`, `SO-UAT-03-2.png` |
| UAT-04 | ตาม workbook Lab 6 | นาที 9 และ 121 แสดง `"Minutes must be between 10 and 120."`; วันพรุ่งนี้แสดง `"The date cannot be in the future."`; End ก่อน Start แสดง `"The end date cannot be before the start date."`; ข้อมูล `/goals/21` คงเดิม (50 mins) | PASS | Krittaphat (Team SO) | 2026-12-12 21:10:20 +07:00 | `SO-UAT-04-1.png`, `SO-UAT-04-2.png` |
| UAT-05 | ตาม workbook Lab 6 | P1 เปิด `/templates` และ PM เปิด `/goals`, `/goals/21` ถูกพาไป `/unauthorized` แสดง `"403 - Forbidden"` ไม่มีข้อมูลรั่ว; PM เปิด `/templates` ใช้งานได้ปกติ | PASS | Krittaphat (Team SO) | 2026-12-12 21:10:24 +07:00 | `SO-UAT-05-1.png`, `SO-UAT-05-2.png` |
| UAT-06 | ตาม workbook Lab 6 | P2 (`demo_participant2`) เปิด `/goals` ไม่เห็นเป้าหมาย `UAT Reading SO-2` ของ P1; เปิด `/goals/21` ตรงๆ แสดง `"Goal not found"`; ข้อมูล P1 คงเดิม (50 mins) | PASS | Krittaphat (Team SO) | 2026-12-12 21:10:28 +07:00 | `SO-UAT-06-1.png`, `SO-UAT-06-2.png` |
| UAT-07 | ตาม workbook Lab 6 (ปรับกฎบันทึกซ้ำวันเดียวกันตาม CR #60) | 1) บันทึกวันนี้ซ้ำ 30 นาที → ระบบบวกเพิ่มเป็น 80 mins (เปลี่ยนตาม CR #60) 2) วันก่อน Start แสดง `"The date must be within the goal period."` 3) เป้าหมายซ้ำแสดง `"You already have an active goal for this activity template..."` 4) Logout แล้วเปิดแท็บใหม่ login P1 ข้อมูลยังอยู่ (80 mins, 26.7%) | PASS (เปลี่ยนตาม CR #60) | Krittaphat (Team SO) | 2026-12-12 21:10:34 +07:00 | `SO-UAT-07-1.png`, `SO-UAT-07-2.png` |
| UAT-08 | ตาม workbook Lab 6 | 1–2) `demo_participant` และ `no_such_user_uat` รหัสผิดแสดง `"Invalid username or password"` เหมือนกัน 3) เว้น password ว่างเบราว์เซอร์ไม่ส่งฟอร์ม 4) login ถูกไป `/dashboard` แสดง `demo_participant` และ `PARTICIPANT` 5) หลัง Logout เปิด `/goals` และกด Back อยู่หน้า `/login` | PASS | Krittaphat (Team SO) | 2026-12-12 21:10:38–21:11 +07:00 | `SO-UAT-08-1.png`, `SO-UAT-08-2.png`, `SO-UAT-08-3.png` |

**หมายเหตุ:** กฎการบันทึกซ้ำวันเดียวกันเปลี่ยนใน Lab 7 (CR #60) ถ้าเคสเดิมคาดว่า "บันทึกซ้ำวันเดียวกันถูกปฏิเสธ" ผลที่คาดหวังใหม่คือ **นาทีถูกบวกเข้า entry เดิม** (ดู UAT-R05) ให้บันทึกเป็น "เปลี่ยนตาม CR #60" ไม่ใช่ FAIL

## 4. ส่วน B: re-test defect SO-F01 (Issue #37)

| เคส | ขั้นตอน | ผลที่คาดหวัง | ผลจริง | PASS/FAIL | ผู้ทดสอบ | วันเวลา | หลักฐาน |
|---|---|---|---|---|---|---|---|
| B-1 | PM login → เปิด `/templates` → Logout → (ไม่ refresh) Participant login | ไปที่ `/dashboard` ไม่ใช่ `/unauthorized` | PM login → `/templates` → Logout → Participant login redirected to `/dashboard` (not `/unauthorized`) | PASS | Krittaphat (Team SO) | 2026-12-11 18:05:31 +07:00 | [`SO-B-1-1.png`](SO-UAT-evidence/SO-B-1-1.png) |
| B-2 | Logout อยู่ → พิมพ์ URL `/templates` (ถูกพาไป `/login`) → Participant login | ไปที่ `/dashboard` | Logged out → `/templates` redirected to `/login` → Participant login redirected to `/dashboard` | PASS | Krittaphat (Team SO) | 2026-12-11 18:05:33 +07:00 | [`SO-B-2-1.png`](SO-UAT-evidence/SO-B-2-1.png) |
| B-3 | Participant เปิด `/goals` → Logout → PM login | ไปที่ `/dashboard` | Participant on `/goals` → Logout → PM login redirected to `/dashboard` | PASS | Krittaphat (Team SO) | 2026-12-11 18:05:35 +07:00 | [`SO-B-3-1.png`](SO-UAT-evidence/SO-B-3-1.png) |
| B-4 | PM เปิด `/templates` → Logout → PM login อีกครั้ง | กลับมาที่ `/templates` | PM on `/templates` → Logout → PM login again returned to `/templates` | PASS | Krittaphat (Team SO) | 2026-12-11 18:05:37 +07:00 | [`SO-B-4-1.png`](SO-UAT-evidence/SO-B-4-1.png) |

## 5. ส่วน C: เคสใหม่สำหรับส่วนที่เปลี่ยนหลัง Lab 6

| เคส | Feature / AC | Role | เงื่อนไขเริ่มต้น | ขั้นตอน | ผลที่คาดหวัง |
|---|---|---|---|---|---|
| **UAT-R01** | F-09 / AC-F09-08 | PM แล้ว Participant | PM มี template ที่ยังไม่ archived | 1) PM แก้ชื่อและช่วงนาที กด Save → reload 2) ใส่ min มากกว่า max กด Save 3) กด Archive 4) Participant เปิด goal ที่ใช้ template นั้น แล้วบันทึก entry | 1) ค่าใหม่แสดงและยังอยู่หลัง reload 2) ข้อความใต้ช่อง เช่น "Max minutes must be at least the min minutes." และค่าไม่เปลี่ยน 3) template มีป้าย archived และไม่มีปุ่มแก้/archive 4) หน้า goal โหลดได้และบันทึก entry ได้ |
| **UAT-R02** | F-10 / AC-F10-09 | Participant | มี goal ที่ active | 1) กดแก้ goal เปลี่ยน target minutes และ end date → Save → reload 2) ใส่ target 0 3) ใส่ end date เป็นเมื่อวาน | 1) ค่าและ % progress อัปเดตและยังอยู่หลัง reload 2) "Enter a whole number greater than 0." 3) "The end date cannot be in the past." และ goal ไม่เปลี่ยน |
| **UAT-R03** | F-11 / AC-F11-09 | Participant | goal active มี entry ภายใน 7 วันล่าสุด | 1) แก้ minutes ของ entry → Save → reload 2) แก้เป็นค่านอกช่วงของ template 3) ลบ entry (ยืนยันใน dialog) | 1) ค่าใหม่และยอดรวม progress อัปเดตและยังอยู่หลัง reload 2) "Minutes must be between X and Y." และค่าไม่เปลี่ยน 3) แถวหาย ยอดรวมลดลงเท่าค่าที่ลบ |
| **UAT-R04** | F-04 / Issue #42 | Participant | – | สร้าง goal ใหม่ ใส่ target minutes = 999999 | ข้อความ "The target cannot exceed 350,400 minutes (960 minutes a day for 365 days)." ไม่ใช่ error ระบบ และไม่มี goal ใหม่ |
| **UAT-R05** | F-05 / AC-F05-07, AC-F05-10 (CR #60) | Participant | goal active ที่ template มี max = M | 1) บันทึก entry วันนี้ A นาที 2) บันทึกวันนี้อีก B นาที (A+B ≤ M) 3) บันทึกวันนี้อีกจนยอดรวมเกิน M | 1) มี entry วันนี้ A นาที 2) ยังมี **แถวเดียว** ของวันนี้ ค่าเป็น A+B 3) "The total for one day cannot exceed M minutes." และค่าเดิมไม่เปลี่ยน |
| **UAT-R06** | F-13 / AC-F13-08 | Participant | goal active | 1) ดู Current streak / Longest streak 2) บันทึก entry วันนี้ (ถ้ายังไม่มี) 3) ลบ entry ของวันกลางช่วงที่ติดกัน | 1) แสดงเป็น "1 day" หรือ "N days" 2) streak อัปเดตทันทีโดยไม่ reload 3) streak ลดลงตามช่วงที่ขาด |
| **UAT-R07** | F-14 / AC-F14-09 | Participant | goal active ที่มี entry หลายวัน | 1) ดูการ์ดสรุป (สถานะ, จำนวนวัน, ยอดนาที, ตารางรายสัปดาห์) 2) กรองช่วงวันที่ให้เหลือบางวัน → Apply 3) ใส่วันเริ่มหลังวันสิ้นสุด → Apply 4) กด Reset | 1) ตัวเลขตรงกับรายการ entry 2) ตัวเลขเปลี่ยนตามช่วงที่กรอง 3) "End date must be on or after the start date." 4) กลับเป็นช่วงเริ่มต้น |
| **UAT-R08** | F-15 / AC-F15-10, AC-F15-09 | Participant | goal active | 1) อ่านการ์ด Reminders 2) เพิ่ม Monday 08:00 แล้ว Saturday 09:00 3) เพิ่ม Monday 08:00 ซ้ำ 4) ลบ "Mon 08:00" 5) reload | 1) มีข้อความ "Reminders are shown here only. No messages are sent." 2) รายการเรียง Mon 08:00, Sat 09:00 ทันทีโดยไม่ reload 3) "This reminder already exists, or the goal has ended." และไม่มีแถวซ้ำ 4) เหลือ Sat 09:00 5) ยังเหลือ Sat 09:00 |
| **UAT-R09** | AC-F13-07, AC-F14-08, AC-F15-08 (สิทธิ์ฝั่ง backend) | ไม่ login / PM | รู้ id ของ goal ของ `demo_participant` (ดูจาก URL `/goals/<id>`) | 1) Logout แล้วพิมพ์ที่ address bar: `/api/goals/<id>/reminders` 2) ทำซ้ำกับ `/api/goals/<id>/summary` และ `/api/goals/<id>/streak` 3) Login เป็น PM แล้วเปิด 3 URL เดิม | 1–2) ได้ JSON error ไม่มีข้อมูลของ goal (HTTP 401; ดูได้ใน DevTools → Network) 3) HTTP 403 ไม่มีข้อมูลของ goal |

### ตารางผลส่วน C (ผู้ทดสอบกรอก)

| เคส | ผลจริง | PASS/FAIL | ผู้ทดสอบ | วันเวลา | หลักฐาน |
|---|---|---|---|---|---|
| UAT-R01 | 1) Template name & range (20–100 mins) persisted after reload. 2) min > max (120 > 60) showed `"Max minutes must be at least the min minutes."` without changing values. 3) Archive added `ARCHIVED` badge and removed Edit/Archive buttons. 4) Participant goal using archived template loaded and recorded 30 mins entry. | PASS | Krittaphat (Team SO) | 2026-12-11 18:05:50 +07:00 | `SO-UAT-R01-1.png` .. `SO-UAT-R01-4.png` |
| UAT-R02 | 1) Target 400 mins and updated end date persisted after reload with updated progress. 2) Target `0` showed `"Enter a whole number greater than 0."`. 3) Past end date (`2026-12-10` on goal starting `2026-11-14`) showed `"The end date cannot be in the past."` without changing goal. | PASS | Krittaphat (Team SO) | 2026-12-11 18:06:05 +07:00 | `SO-UAT-R02-1.png` .. `SO-UAT-R02-3.png` |
| UAT-R03 | 1) Entry edited to 60 mins and persisted after reload with updated total. 2) Out-of-range value (`5` for 10–120 mins) showed `"Minutes must be between 10 and 120."`. 3) Deleted entry after confirming dialog; row removed and total decreased. | PASS | Krittaphat (Team SO) | 2026-12-11 18:06:11 +07:00 | `SO-UAT-R03-1.png` .. `SO-UAT-R03-3.png` |
| UAT-R04 | Creating goal with target `999999` showed `"The target cannot exceed 350,400 minutes (960 minutes a day for 365 days)."` and created no goal. | PASS | Krittaphat (Team SO) | 2026-12-11 18:05:56 +07:00 | `SO-UAT-R04-1.png` |
| UAT-R05 | 1) Recorded 20 mins today (1 row). 2) Recorded 25 mins again today → merged into 1 row showing 45 mins. 3) Recording 100 mins (total > 120) showed `"The total for one day cannot exceed 120 minutes."` and kept 45 mins unchanged. | PASS | Krittaphat (Team SO) | 2026-12-11 18:06:07 +07:00 | `SO-UAT-R05-1.png` .. `SO-UAT-R05-3.png` |
| UAT-R06 | 1–2) Streak updated immediately without reload (`CURRENT STREAK 4 days`). 3) Deleting middle day (`2026-12-10`) reduced `CURRENT STREAK` to `1 day`. | PASS | Krittaphat (Team SO) | 2026-12-11 18:06:15 +07:00 | `SO-UAT-R06-1.png` .. `SO-UAT-R06-2.png` |
| UAT-R07 | 1) Summary card (status, days recorded, total minutes, weekly table) matched entries. 2) Date filter updated counts. 3) Start > end showed `"End date must be on or after the start date."`. 4) Reset restored default range. | PASS | Krittaphat (Team SO) | 2026-12-11 18:06:17 +07:00 | `SO-UAT-R07-1.png` .. `SO-UAT-R07-4.png` |
| UAT-R08 | 1) Disclaimer `"Reminders are shown here only. No messages are sent."` visible. 2) Added Mon `08:00` and Sat `09:00` immediately. 3) Duplicate Mon `08:00` showed `"This reminder already exists, or the goal has ended."`. 4–5) Deleted Mon `08:00`; Sat `09:00` remained after reload. | PASS | Krittaphat (Team SO) | 2026-12-11 18:06:22 +07:00 | `SO-UAT-R08-1.png` .. `SO-UAT-R08-3.png` |
| UAT-R09 | 1–2) Logged out requests to `/api/goals/20/{reminders,summary,streak}` returned HTTP `401` (`{"error":"Unauthorized"}`). 3) PM (`admin_pm`) requests to the same 3 endpoints returned HTTP `403` (`{"error":"Forbidden"}`). | PASS | Krittaphat (Team SO) | 2026-12-11 18:06:27 +07:00 | `SO-UAT-R09-1.png` .. `SO-UAT-R09-2.png` |

ภาพหลักฐานทั้งหมดอยู่ใน [`SO-UAT-evidence/`](SO-UAT-evidence/)

## 6. การรายงาน defect และ re-test

- ผลไม่ตรงกับที่คาดหวัง → เปิด Issue ด้วย template `.github/ISSUE_TEMPLATE/defect.md` ตั้งชื่อ `[UAT Defect SO-Fxx] ...` ระบุเคส, เวอร์ชัน, ขั้นตอนทำซ้ำ, ผลที่คาดหวัง/ผลจริง และระดับความรุนแรงที่เสนอ (Critical / Major / Minor)
- Product Team triage และแก้ตามขั้นตอนปกติ (RED/GREEN, review, CI, deploy) แล้วแจ้งเวอร์ชันใหม่
- ผู้ทดสอบ re-test เคสที่กระทบบนเวอร์ชันใหม่ และบันทึกในตารางด้านล่าง

| Defect | เคสที่ re-test | เวอร์ชันที่ re-test | ผลจริง | PASS/FAIL | ผู้ทดสอบ | วันเวลา |
|---|---|---|---|---|---|---|
| – (ไม่มี defect ใหม่จากรอบนี้) | | | | | | |

## 7. ข้อจำกัดที่ทราบแล้ว (ไม่ใช่ defect)

- F-15 เก็บและแสดงตารางเตือนเท่านั้น **ไม่ส่งข้อความจริง** (อีเมล, push, SMS) ตาม FR-16 และ AC-F15-09
- Goal ที่จบแล้ว (end date ก่อนวันนี้) แก้ goal, แก้/ลบ entry และเพิ่ม/ลบ reminder ไม่ได้ตาม BR-05 ปุ่มเหล่านี้จึงไม่แสดง
- Entry แก้/ลบได้เฉพาะ 7 วันล่าสุด (BR-03)

## 8. กำหนดเวลา

| รายการ | กำหนด |
|---|---|
| ส่งผลส่วน A–C กลับให้ Product Team | 12 ธ.ค. 2026 |
| re-test defect ที่แก้ (ถ้ามี) | 13 ธ.ค. 2026 ก่อน 18:00 |
| Product Team ส่ง Final Delivery PDF | 13 ธ.ค. 2026 23:59 |
