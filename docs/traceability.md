# Requirements Traceability Matrix (Part B)

**ผลิตภัณฑ์:** Study Habit Tracker | **อ้างอิง:** SRS v0.2 และ `features.md` v0.1 | **เวอร์ชัน:** 0.1 (ร่าง)

อ่านตารางจากซ้ายไปขวา: ความต้องการ → feature ที่รับผิดชอบ → sprint ที่สร้าง → วิธีและ sprint ที่ตรวจสอบ
สถานะ AC/Test ของ Sprint 1 และ Sprint 2 กรอกเลขจริงและผลการรันแล้ว (Sprint 2 release เข้า `main` แล้วใน PR #52, tag `v2.0-sprint2`) ส่วน Sprint 3 กรอกตามสถานะใน `sprint-3-staging` ณ 29 พ.ย. 2026

## 1. Functional Requirements

| Requirement | Feature | Sprint (สร้าง) | วิธีตรวจสอบ (วางแผน) | Sprint (ตรวจ) | สถานะ |
|---|---|---|---|---|---|
| FR-01 login | F-01 | 1 | API integration: login ถูก/ผิด | 1 | implement แล้ว — AC-F01-01, 02 · TEST-F01-01, 02a–c ผ่าน (@c7c0508) |
| FR-02 logout | F-01 | 1 | API integration: ใช้ session หลัง logout ไม่ได้ | 1 | implement แล้ว — AC-F01-04 · TEST-F01-04a, b ผ่าน (@c7c0508) |
| FR-03 ผู้ใช้ปัจจุบัน | F-01 | 1 | API integration | 1 | implement แล้ว — AC-F01-03 · TEST-F01-03 ผ่าน (@c7c0508) |
| FR-04 PM สร้างแม่แบบ | F-03 | 1 | API integration + persistence | 1 | ผ่าน — AC-F03-01 · TEST-F03-01 (@b081a81) |
| FR-05 PM ดูรายการแม่แบบ | F-03 | 1 | API integration | 1 | ผ่าน — AC-F03-04 · TEST-F03-04 (@b081a81) |
| FR-06 Participant ดูแม่แบบ | F-03 | 1 | API integration | 1 | ผ่าน — AC-F03-05 · TEST-F03-05 (@b081a81) |
| FR-07 ตั้งเป้าหมาย | F-04 | 1 | API integration + unit | 1 | ผ่าน — AC-F04-01 · TEST-F04-01 (@b081a81) |
| FR-08 บันทึกรายวัน (v0.3: บันทึกซ้ำวันเดิมบวกนาที) | F-05 | 1 (แก้ใน Lab 7) | API integration + E2E journey | 1 | ผ่าน — AC-F05-01 · TEST-F05-01 (@5370950); กฎใหม่ (#60) — AC-F05-09, 10 · TEST-F05-08d, 08e, UI-01–03 รอ implement |
| FR-09 ดูความคืบหน้า | F-06 | 1 | Unit (คำนวณ) + API | 1 | ผ่าน — AC-F06-01 · TEST-F06-01a–c (@5370950) |
| FR-10 ดูประวัติ | F-06 | 1 | API integration | 1 | ผ่าน — AC-F06-02 · TEST-F06-02 (@5370950) |
| FR-11 แก้ไข/archive แม่แบบ | F-09 | 2 | API integration + unit + UI (manual demo พร้อม screenshot) | 2 | implement แล้ว — AC-F09-01–07 · TEST-F09-01–09 ผ่าน (@cfa2c8a); AC-F09-08 · UI ผ่าน Vitest (@5c1f7e4), TEST-F09-10 demo พร้อม screenshot (`evidence/F-09-ui-*-43ea6e0.png`); review และ merge เข้า `sprint-2-staging` แล้ว (PR #49), release เข้า `main` แล้ว (PR #52, `v2.0-sprint2`) |
| FR-12 แก้ไขเป้าหมาย | F-10 | 2 | API integration + unit + UI (manual demo พร้อม screenshot) | 2 | implement แล้ว — AC-F10-01–08 · TEST-F10-01–09 ผ่าน (@41b5139); AC-F10-09 · UI ผ่าน Vitest (@471121f), TEST-F10-10 demo พร้อม screenshot (`evidence/F-10-ui-*-e50a248.png`); review และ merge เข้า `sprint-2-staging` แล้ว (PR #48), release เข้า `main` แล้ว (PR #52, `v2.0-sprint2`) |
| FR-13 แก้ไข/ลบ entry | F-11 | 2 | API integration + unit + UI (manual demo พร้อม screenshot) | 2 | implement แล้ว — AC-F11-01–08 · TEST-F11-01–09 ผ่าน (@7410808); AC-F11-09 · UI ผ่าน Vitest (@173a82a), TEST-F11-10 demo พร้อม screenshot (`evidence/F-11-ui-*-6786754.png`); review และ merge เข้า `sprint-2-staging` แล้ว (PR #46), release เข้า `main` แล้ว (PR #52, `v2.0-sprint2`) |
| FR-14 streak | F-13 | 3 | API integration + unit + UI (manual demo พร้อม screenshot) | 3 | implement แล้ว — AC-F13-01–07 · TEST-F13-01–09 ผ่าน (@155ba08); AC-F13-08 · UI ผ่าน Vitest (@ebc9481), TEST-F13-11 demo พร้อม screenshot (`evidence/F-13-ui-*-ebc9481.png`); review และ merge เข้า `sprint-3-staging` แล้ว (PR #55), release เข้า `main` แล้ว (PR #59 และ #69; tag `v3.0-sprint3` @d5b63aa) |
| FR-15 สรุปและกรอง | F-14 | 3 | API integration + unit + UI (manual demo พร้อม screenshot) | 3 | implement แล้ว (Issue #64) — RED @bc8085f (backend 25 failed, frontend 6 failed); GREEN @17ca66b: AC-F14-01–08 · TEST-F14-01a–09d ผ่าน, AC-F14-09 · TEST-F14-10a–10f ผ่าน Vitest (backend 421/421, frontend 59/59, `evidence/F-14-*-run.txt`); review และ merge เข้า `sprint-3-staging` แล้ว (PR #65), release เข้า `main` แล้ว (PR #69, tag `v3.0-sprint3` @d5b63aa); TEST-F14-11 (manual demo) ผ่านบนเว็บจริง `v3.0-sprint3` (Cloud Run revision `study-habit-00014-sfz`, image build จาก `d5b63aa`) เมื่อ 2026-12-11 (Participant, goal active มี entry ในสามสัปดาห์): ช่วงเริ่มต้น 4 วัน 245 นาที, กรองสัปดาห์เดียว 2 วัน 80 นาที, ช่วงกลับด้านขึ้น "End date must be on or after the start date.", Reset กลับค่าเริ่มต้น และตัวเลขตรงกับ API ทุกขั้น; เป็นการทดสอบของทีมเอง ไม่ใช่ UAT อิสระ (UAT อิสระของ F-14 คือ UAT-R07 ใน `docs/labs/lab-06/final-retest.md` ผ่าน); ภาพหน้าจอ `evidence/F-14-ui-1` ถึง `4-*-v3.0-sprint3.jpg` ถ่ายซ้ำขั้นตอนเดิมบนเว็บจริงเมื่อ 2026-12-12 (Asia/Bangkok) หลังทีมผู้ทดสอบเพิ่ม entry วันที่ 9 และ 11 ธ.ค. และลบของวันที่ 10 ธ.ค. ใน UAT-R06 ตัวเลขจึงต่างจากวันที่ 2026-12-11: ช่วงเริ่มต้น 5 วัน 305 นาที, กรอง 07–13 ธ.ค. 3 วัน 140 นาที |
| FR-16 ตารางเตือน | F-15 | 3 | API integration + persistence + UI (manual demo พร้อม screenshot) | 3 | implement แล้ว (Issue #67) — RED @61bb5a9 (backend 61 failed, frontend 8 failed); GREEN @8904402: AC-F15-01–09 · TEST-F15-01a–11 ผ่าน (รวม 09d ใน `PROTECTED_ENDPOINTS`), AC-F15-10 · TEST-F15-12a–12h ผ่าน Vitest (backend 484/484, frontend 67/67, `evidence/F-15-*-run.txt`); migration `003_goal_reminders.sql` (schema เปลี่ยนครั้งแรกใน Sprint 3); review และ merge เข้า `sprint-3-staging` แล้ว (PR #68), release เข้า `main` แล้ว (PR #69, tag `v3.0-sprint3` @d5b63aa); TEST-F15-13 (manual demo) ผ่านบนเว็บจริง `v3.0-sprint3` (Cloud Run revision `study-habit-00014-sfz`, image build จาก `d5b63aa`) เมื่อ 2026-12-11 (Participant, goal active ไม่มีช่อง): เพิ่ม Mon 08:00 และ Sat 09:00 เรียงถูก, เพิ่ม Mon 08:00 ซ้ำขึ้น "This reminder already exists, or the goal has ended." (API ตอบ 409), ลบ Mon 08:00 แล้วเหลือ Sat 09:00 และตรงกันหลัง reload (`GET /api/goals/:id/reminders` ตรงกับหน้าจอ, migration 003 ทำงานบนฐานข้อมูลจริง); เป็นการทดสอบของทีมเอง ไม่ใช่ UAT อิสระ (UAT อิสระของ F-15 คือ UAT-R08 ใน `docs/labs/lab-06/final-retest.md` ผ่าน); ภาพหน้าจอ `evidence/F-15-ui-1` ถึง `5-*-v3.0-sprint3.jpg` ถ่ายซ้ำขั้นตอนเดิมบนเว็บจริงเมื่อ 2026-12-12 (Asia/Bangkok) |

## 2. Business Rules

| Requirement | Feature | Sprint (สร้าง) | วิธีตรวจสอบ (วางแผน) | Sprint (ตรวจ) | สถานะ |
|---|---|---|---|---|---|
| BR-01 1 entry ต่อวัน (v0.3: สะสมนาที) | F-05 (คงไว้ใน F-11) | 1 (แก้ใน Lab 7) | Unit + DB integration (unique) | 1 | กฎเดิมผ่าน — AC-F05-02 · TEST-F05-02a, 02b (@5370950); กฎใหม่ (#60) — AC-F05-02, 07 · TEST-F05-02a, 02c, 08a, 08b รอ implement |
| BR-02 ช่วงค่า entry | F-03 (นิยาม), F-05 (บังคับ) | 1 | Unit boundary: 0, 1, 960, 961, ทศนิยม | 1 | ส่วนแม่แบบผ่าน — AC-F03-03 · TEST-F03-03a–c, TEST-F03-U1 (@b081a81); entry ผ่าน — AC-F05-03 · TEST-F05-03a, 03b (@5370950) |
| BR-03 ช่วงวันที่ entry | F-05 | 1 | Unit boundary: วันนี้, พรุ่งนี้, ย้อน 7 และ 8 วัน, นอกช่วงเป้าหมาย | 1 | ผ่าน — AC-F05-04 · TEST-F05-04a–f (@5370950) |
| BR-04 เงื่อนไขเป้าหมาย | F-04 | 1 | Unit boundary | 1 | ผ่าน — AC-F04-02 · TEST-F04-02a–e, TEST-F03-U1 (@b081a81) |
| BR-05 สถานะเป้าหมาย / 1 active ต่อแม่แบบ | F-04, F-05 | 1 | Unit + API (entry หลังสิ้นสุด, เป้าหมายซ้อน) | 1 | ส่วนเป้าหมายผ่าน — AC-F04-03, AC-F04-07 · TEST-F04-03a–e, TEST-F04-07 (@b081a81); entry หลังสิ้นสุดผ่าน — AC-F05-05 · TEST-F05-05a, 05b (@5370950) |
| BR-06 คำนวณความคืบหน้า | F-06 | 1 | Unit (รวม case เกินเป้า) | 1 | ผ่าน — AC-F06-01 · TEST-F06-01a–c (@5370950) |
| BR-07 เฉพาะ PM จัดการแม่แบบ | F-02, F-03 | 1 | API role test | 1 | ส่วน middleware ผ่าน — AC-F02-02 · TEST-F02-02a–c (@c7c0508) รอตรวจกับ endpoint จริงใน F-03; endpoint แม่แบบผ่าน — AC-F03-02 · TEST-F03-02 (@b081a81) |
| BR-08 ข้อมูลเป็นของเจ้าของ / PM อ่านไม่ได้ | F-02, F-04, F-05, F-06 | 1 | API ownership + role test | 1 | ส่วน middleware ผ่าน — AC-F02-03 · TEST-F02-03a–c (@c7c0508) รอตรวจกับ endpoint จริงใน F-04 ถึง F-06; endpoint เป้าหมายผ่าน — AC-F04-05, AC-F04-06 · TEST-F04-05, 06a–b (@b081a81); entry/progress ผ่าน — AC-F05-06, AC-F06-03 · TEST-F05-06a–b, TEST-F06-03a–b (@5370950) |
| BR-09 หน่วยคงที่ | F-03, F-05 | 1 | Unit | 1 | ส่วนแม่แบบผ่าน — AC-F03-01, AC-F03-03 · TEST-F03-01, TEST-F03-03c (@b081a81); entry ผ่าน (minutes integer ใน template range) — AC-F05-03 · TEST-F05-03b (@5370950) |

## 3. Non-Functional Requirements

| Requirement | Feature / ความรับผิดชอบ | Sprint (สร้าง) | วิธีตรวจสอบ (วางแผน) | Sprint (ตรวจ) | สถานะ |
|---|---|---|---|---|---|
| NFR-01 ไม่มี session → 401 | F-01, F-02 | 1 | API test ครอบคลุมทุก endpoint ที่ป้องกัน | 1 (ทดสอบซ้ำทุก sprint) | ผ่านกับ endpoint ปัจจุบัน — AC-F02-01 · TEST-F02-01a, b (@c7c0508); endpoint F-05/F-06 เพิ่มใน PROTECTED_ENDPOINTS — TEST-F05-07a–c (@5370950) |
| NFR-02 hash รหัสผ่าน | F-01 | 1 | Integration บน DB + ตรวจโค้ด | 1 | ผ่าน — AC-F01-06 · TEST-F01-06 (@c7c0508) |
| NFR-03 session หมดอายุ 8 ชม. | F-01 | 1 | API test ด้วย token หมดอายุ/ถูกเพิกถอน | 1 | ผ่าน — AC-F01-04, 05, 07 · TEST-F01-04, 05a, 05b, 07 (@c7c0508) |
| NFR-04 ข้อมูลอยู่รอดหลังรีสตาร์ต | F-07 | 1 | Integration: เขียน → รีสตาร์ต → อ่าน | 1 | ผ่าน — AC-F07-01 · TEST-F07-01 (@dcc34b6) |
| NFR-05 ส่งพร้อมกันเหลือ 1 entry | F-05 (พึ่ง F-07) | 1 | Integration คำขอขนาน | 1 | กฎเดิมผ่าน — TEST-F05-02b (5 req → 1 success, 4×409) (@5370950); กฎใหม่ (#60) — AC-F05-08 · TEST-F05-02b, 08c รอ implement |
| NFR-06 error ไม่เปิดเผยข้อมูลภายใน | F-02 | 1 | API test ตรวจรูปแบบ error | 1 | ผ่าน — AC-F02-04 · TEST-F02-04a–c (@c7c0508) |
| NFR-07 ติดตั้งใน 15 นาที | F-08 | 1 | เพื่อนทำตาม README บนเครื่องสะอาด | 1 | ผ่านบางส่วน — AC-F08-01: clone ใหม่จาก staging → migrate → seed → start → login/logout → รันเทสต์ ผ่านบนเครื่องของ Alongkron1234 (7 พ.ย. 2026, @dcc34b6, ไม่ได้จับเวลา 15 นาที); รอ atiwit ลองซ้ำตามสเปก |
| NFR-08 ไม่ commit secret | F-08 | 1 | สแกน repo + review | 1 | ผ่าน — AC-F08-02: สแกนทั้ง history ไม่พบ secret จริง มีเฉพาะ `.env.example` และ `backend/.env.test.example`, `.env*` อยู่ใน `.gitignore` (7 พ.ย. 2026, @dcc34b6) |
| NFR-09 p95 < 500 ms | F-12 | 2 | สคริปต์จับเวลา (`npm run perf`) + unit/integration ของสคริปต์ | 2 | implement แล้ว — AC-F12-01–05 · TEST-F12-01a–07, 09 ผ่าน (@e57c9f0); AC-F12-06 · TEST-F12-08 รันด้วยมือ ผ่าน 8/8 endpoint, p95 สูงสุด 55.1 ms (login) กับ 1,095 entry (`evidence/F-12-perf-run.txt` @e57c9f0); รันซ้ำบน `sprint-2-staging` @a462f7a (รวม F-09–F-12) ผ่าน 8/8, p95 สูงสุด 50.8 ms (login); review และ merge แล้ว (PR #50), รอ release |
| NFR-10 รันใน container | F-16 | Lab 5 | Docker build/run | Lab 5 | วางแผน |

## 4. ตรวจความครอบคลุม (Coverage check)

| รายการ | จำนวนใน SRS | ผูกกับ feature แล้ว | ยังไม่ครอบคลุม |
|---|---|---|---|
| FR | 16 | 16 | 0 |
| BR | 9 | 9 | 0 |
| NFR | 10 | 10 | 0 |

ข้อสังเกต
- **Sprint 1** ครอบคลุม FR-01 ถึง FR-10, BR ทั้ง 9 ข้อ (ใช้ครั้งแรกใน Sprint 1) และ NFR-01 ถึง NFR-08
- BR-01, BR-02, BR-03 ถูกใช้ซ้ำใน F-11 (Sprint 2) จึงต้องมี regression test ว่ากฎยังบังคับหลังเพิ่มการแก้ไข entry
- NFR-01 และ BR-08 ใช้กับ endpoint ใหม่ทุกตัวใน Sprint 2–3 ต้องเพิ่มการทดสอบทุกครั้งที่เพิ่ม endpoint
- NFR-10 ไม่ใช่งานของ Deliverable 1 ประเมินใน Lab 5
- **Sprint 2** ครอบคลุม FR-11 ถึง FR-13 และ NFR-09; endpoint ใหม่ของ F-09, F-10, F-11 อยู่ใน `PROTECTED_ENDPOINTS` (NFR-01, BR-08) และ regression ของ BR-01, BR-02, BR-03 ผ่านทั้ง suite (backend 357 tests, frontend 46 tests @a462f7a)
- endpoint ใหม่ของ Sprint 2 ยังไม่อยู่ในรายการที่วัดโดย `npm run perf` (contract F-12 S-2) ต้องตัดสินใจว่าจะเพิ่มก่อน release หรือใน Sprint 3
- **Sprint 3** (ณ 29 พ.ย.): FR-14 implement และเทสต์แล้ว (`GET /api/goals/:id/streak` อยู่ใน `PROTECTED_ENDPOINTS`, backend 384 tests @155ba08, frontend 50 tests @ebc9481); FR-15 และ FR-16 มี contract ที่ review แล้ว รอ implement ในช่วง 30 พ.ย. – 11 ธ.ค.

## 5. การเปลี่ยนแปลงที่ตกลงกันแล้ว (Approved changes)

| วันที่ | การเปลี่ยนแปลง | เหตุผล | ผลต่อ traceability |
|---|---|---|---|
| 2 พ.ย. 2026 | SRS v0.1 → v0.2: เลข FR เปลี่ยนเป็น FR-01 ถึง FR-16, เพิ่ม BR-04/05 ใหม่ (นิยามเป้าหมาย), เพิ่ม NFR-05/06 | ปิดความกำกวมก่อนเริ่ม traceability | ตารางนี้อ้างเลขของ v0.2 ทั้งหมด |
| 7 พ.ย. 2026 | เพิ่มงาน UI-01 (issue #6) ใน Sprint 1 | สเปก Sprint 1 ต้องมี journey UI → API → DB | ผ่าน — AC-UI-01 ถึง AC-UI-06 · TEST-UI-01 ถึง TEST-UI-06 (@0cc7e3e) ครอบคลุม login/logout/route guard/state feedback บนเบราว์เซอร์ |
| 27 พ.ย. 2026 | F-11 นำ UI เข้ามาในขอบเขต (contract v1.1 S-14, AC-F11-09, TEST-F11-10) และ F-09/F-10 ทำ UI ในแนวเดียวกัน | สเปก Sprint 2 ต้องแสดงให้เห็นว่าการแก้ไขข้อมูลใช้งานได้จริงบนหน้าจอ ไม่ใช่แค่ API | เพิ่ม AC-F09-08, AC-F10-09, AC-F11-09 และ TEST-F09-10, TEST-F10-10, TEST-F11-10 (demo พร้อม screenshot) |
| 28 พ.ย. 2026 | แก้บั๊ก #42: `POST /api/goals` จำกัด `target_minutes` ไม่เกิน 350400 (PR #47) | ค่าเกินช่วง INTEGER ทำให้ API ตอบ 500 แทนที่จะตอบ 400 พร้อมรายละเอียด field | เพิ่มกฎใน F-04 (BR-04) และ validation ใช้ร่วมกับ F-10; ผ่านทั้ง suite; ปิด Issue #42 ตอน release |
| 28 พ.ย. 2026 | ข้อความ UI ทั้งหมดเป็นภาษาอังกฤษ; contract F-09 v1.2, F-10 v1.2, F-11 v1.3 แก้ชื่อปุ่มและข้อความให้ตรงกับ UI | ผล review PR #46: ทั้งแอปเป็นภาษาอังกฤษ | ไม่เปลี่ยน requirement หรือ AC ที่เป็นพฤติกรรม |

## 6. Independent UAT บนเวอร์ชันสุดท้าย (ทีม SO)

ทดสอบโดยทีม SO (Krittaphat) ที่ `v3.0-sprint3` (`main @ d5b63aa`) บนเว็บจริง (ส่วน B/C เมื่อ 2026-12-11 18:05–18:06, ส่วน A เมื่อ 2026-12-12 21:10–21:11 +07:00; รันด้วยสคริปต์ Playwright ตามที่ผู้ทดสอบเปิดเผย) รายละเอียดและภาพหลักฐานอยู่ใน `docs/labs/lab-06/final-retest.md` และ `docs/labs/lab-06/SO-UAT-evidence/`

| เคส UAT | Requirement | Feature / AC | ผล |
|---|---|---|---|
| UAT-01..08 (Lab 6 regression) | FR-01–FR-10, BR-01–BR-09 | ตาม workbook Lab 6 (UAT-06 = ownership BR-08, UAT-07 ปรับตาม CR #60) | PASS 8/8 |
| B-1..B-4 (re-test SO-F01, #37) | FR-01, FR-02, BR-07 | route guard หลัง logout/login | PASS 4/4 |
| UAT-R01 | FR-11 | F-09 / AC-F09-08 | PASS |
| UAT-R02 | FR-12, BR-04 | F-10 / AC-F10-09 | PASS |
| UAT-R03 | FR-13, BR-02 | F-11 / AC-F11-09 | PASS |
| UAT-R04 | FR-07, BR-04 | F-04 / Issue #42 | PASS |
| UAT-R05 | FR-08, BR-01 (CR #60) | F-05 / AC-F05-07, AC-F05-10 | PASS |
| UAT-R06 | FR-14 | F-13 / AC-F13-08 | PASS |
| UAT-R07 | FR-15 | F-14 / AC-F14-09 | PASS |
| UAT-R08 | FR-16 | F-15 / AC-F15-09, AC-F15-10 | PASS |
| UAT-R09 | NFR-01, BR-08 (PM อ่านข้อมูล Participant ไม่ได้) | AC-F13-07, AC-F14-08, AC-F15-08 | PASS (401 ไม่ login, 403 PM) |

ข้อสังเกต
- ownership ของ BR-08 ผ่านใน UAT-06 (`demo_participant2` เปิด goal ของ P1 ได้ "Goal not found")
- endpoint ของ Sprint 3 (streak/summary/reminders) ตรวจใน UAT เฉพาะ 401/403 (UAT-R09); ownership ข้ามผู้ใช้ของ endpoint เหล่านี้ตรวจด้วย automated test แทน: TEST-F13-09b, TEST-F14-09b, TEST-F15-09b (Participant B เรียก goal ของ A → 404, DB ไม่เปลี่ยน) ผ่านใน CI ของ commit สุดท้าย `d5b63aa` (GitHub Actions run 48715912430: backend 484/484, frontend 67/67; `docs/sprints/sprint-3/evidence/final-d5b63aa-ci-tests.txt`)
- ไม่มี defect ใหม่จากรอบนี้
