# Final UAT re-test (Final Delivery): ชุดเอกสารสำหรับทีมผู้ทดสอบอิสระ

**ผู้ทดสอบ:** ทีม SO (ทีมเดียวกับ Lab 6) | **ผู้เตรียมเอกสาร:** Product Team (@atiwit, @Alongkron1234) | **เวอร์ชันเอกสาร:** 1.0 | **วันที่:** 11 ธ.ค. 2026

> ช่อง **ผลจริง**, **PASS/FAIL**, **ผู้ทดสอบ**, **วันเวลา** และ **หลักฐาน** ต้องกรอกโดยผู้ทดสอบจากการทดสอบจริงเท่านั้น
> Product Team และ AI ไม่กรอกช่องเหล่านี้ (ดู `docs/ai-use-declaration.md`)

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

- **รหัสผ่านส่งให้ทางแชตส่วนตัวเท่านั้น** ไม่อยู่ใน repo, PDF หรือภาพหน้าจอ ผู้ทดสอบพิมพ์รหัสผ่านเอง
- ข้อมูลทั้งหมดเป็นข้อมูลสังเคราะห์ สร้าง template / goal / entry ใหม่ได้ตามต้องการ
- เวลาที่ระบบใช้คือเวลาไทย (Asia/Bangkok) "วันนี้" หมายถึงวันตามเวลาไทย
- ทุกภาพหน้าจอขอให้เห็น URL และวันเวลาของเครื่อง ตั้งชื่อไฟล์ `SO-<รหัสเคส>-<ลำดับ>.png`

## 3. ส่วน A: เคส UAT เดิมของ Lab 6 (regression บนเวอร์ชันสุดท้าย)

ใช้ขั้นตอนและผลที่คาดหวังตาม **workbook Lab 6 ฉบับเดิม** ทุกเคส (UAT-01 เป็นต้นไป เพิ่มแถวให้ครบตามจำนวนเคสใน workbook)

| เคส | ขั้นตอน / ผลที่คาดหวัง | ผลจริง | PASS/FAIL | ผู้ทดสอบ | วันเวลา | หลักฐาน |
|---|---|---|---|---|---|---|
| UAT-01 | ตาม workbook Lab 6 | | | | | |
| UAT-02 | ตาม workbook Lab 6 | | | | | |
| UAT-03 | ตาม workbook Lab 6 | | | | | |
| UAT-04 | ตาม workbook Lab 6 | | | | | |
| UAT-05 | ตาม workbook Lab 6 | | | | | |
| UAT-06 | ตาม workbook Lab 6 | | | | | |
| UAT-07 | ตาม workbook Lab 6 | | | | | |
| UAT-08 | ตาม workbook Lab 6 | | | | | |

**หมายเหตุ:** กฎการบันทึกซ้ำวันเดียวกันเปลี่ยนใน Lab 7 (CR #60) ถ้าเคสเดิมคาดว่า "บันทึกซ้ำวันเดียวกันถูกปฏิเสธ" ผลที่คาดหวังใหม่คือ **นาทีถูกบวกเข้า entry เดิม** (ดู UAT-R05) ให้บันทึกเป็น "เปลี่ยนตาม CR #60" ไม่ใช่ FAIL

## 4. ส่วน B: re-test defect SO-F01 (Issue #37)

| เคส | ขั้นตอน | ผลที่คาดหวัง | ผลจริง | PASS/FAIL | ผู้ทดสอบ | วันเวลา | หลักฐาน |
|---|---|---|---|---|---|---|---|
| B-1 | PM login → เปิด `/templates` → Logout → (ไม่ refresh) Participant login | ไปที่ `/dashboard` ไม่ใช่ `/unauthorized` | | | | | |
| B-2 | Logout อยู่ → พิมพ์ URL `/templates` (ถูกพาไป `/login`) → Participant login | ไปที่ `/dashboard` | | | | | |
| B-3 | Participant เปิด `/goals` → Logout → PM login | ไปที่ `/dashboard` | | | | | |
| B-4 | PM เปิด `/templates` → Logout → PM login อีกครั้ง | กลับมาที่ `/templates` | | | | | |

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
| UAT-R01 | | | | | |
| UAT-R02 | | | | | |
| UAT-R03 | | | | | |
| UAT-R04 | | | | | |
| UAT-R05 | | | | | |
| UAT-R06 | | | | | |
| UAT-R07 | | | | | |
| UAT-R08 | | | | | |
| UAT-R09 | | | | | |

## 6. การรายงาน defect และ re-test

- ผลไม่ตรงกับที่คาดหวัง → เปิด Issue ด้วย template `.github/ISSUE_TEMPLATE/defect.md` ตั้งชื่อ `[UAT Defect SO-Fxx] ...` ระบุเคส, เวอร์ชัน, ขั้นตอนทำซ้ำ, ผลที่คาดหวัง/ผลจริง และระดับความรุนแรงที่เสนอ (Critical / Major / Minor)
- Product Team triage และแก้ตามขั้นตอนปกติ (RED/GREEN, review, CI, deploy) แล้วแจ้งเวอร์ชันใหม่
- ผู้ทดสอบ re-test เคสที่กระทบบนเวอร์ชันใหม่ และบันทึกในตารางด้านล่าง

| Defect | เคสที่ re-test | เวอร์ชันที่ re-test | ผลจริง | PASS/FAIL | ผู้ทดสอบ | วันเวลา |
|---|---|---|---|---|---|---|
| | | | | | | |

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
