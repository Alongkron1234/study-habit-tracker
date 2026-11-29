# แผน 3 Sprint (Part D)

**ผลิตภัณฑ์:** Study Habit Tracker | **อ้างอิง:** SRS v0.2, `features.md` v0.1, `traceability.md` v0.1 | **เวอร์ชัน:** 0.1 (ร่าง)

## 1. ภาพรวม

แผนแบ่ง feature ทั้ง 16 รายการ (F-01 ถึง F-16) ลง 3 sprint ให้ครอบคลุม baseline ทั้งหมด โดยผูกกับกำหนดส่งจริงของวิชา

| Sprint | ช่วงเวลา | เป้าหมาย | Checkpoint |
|---|---|---|---|
| 1 | ถึง 8 พ.ย. | ผลิตภัณฑ์เล็กที่ทำงานได้: auth + สิทธิ์ + ข้อมูลถาวร + domain slice | Deliverable 1 (8 พ.ย.) |
| 2 | 9–29 พ.ย. | ขยายแกนหลัก: แก้ไข/archive/แก้ entry ภายใต้ contract | Deliverable 2 (29 พ.ย.) ต้องเสร็จครบ |
| 3 | 9 พ.ย. – 13 ธ.ค. | feature ที่เหลือ, integration, hardening, แก้ defect | คืบหน้าที่ 29 พ.ย. เสร็จ 13 ธ.ค. |

หลักการ: feature ของ sprint ใดต้องมี contract (Feature SDS, AC, STS, DoD) ก่อน implement เสมอ และถ้าต้องย้าย feature ข้าม sprint จะบันทึกเป็นการเปลี่ยนที่มีเหตุผล ไม่ลดงานเงียบๆ

## 2. Sprint 1: ผลิตภัณฑ์เล็กที่ทำงานได้

**เป้าหมาย:** ผู้ใช้ login ได้ PM สร้างแม่แบบ Participant ตั้งเป้าหมาย บันทึกรายวัน และดูความคืบหน้า โดยมีเทสต์สำหรับกฎธุรกิจ สิทธิ์ และการเก็บข้อมูลถาวร

| Feature | ชื่อ | Requirement หลัก |
|---|---|---|
| F-07 | ข้อมูลถาวรและ seed | NFR-04 (และ unique constraint ของ NFR-05) |
| F-01 | การยืนยันตัวตน | FR-01–03, NFR-01–03 |
| F-02 | การควบคุมสิทธิ์และ error ปลอดภัย | BR-07, BR-08, NFR-06 |
| F-03 | แม่แบบกิจกรรม | FR-04–06, BR-02, BR-09 |
| F-04 | การตั้งเป้าหมาย | FR-07, BR-04, BR-05 |
| F-05 | บันทึกรายวัน | FR-08, BR-01–03, NFR-05 |
| F-06 | ความคืบหน้าและประวัติ | FR-09, FR-10, BR-06 |
| F-08 | ติดตั้งและ config | NFR-07, NFR-08 |
| UI-01 | หน้าจอ React ครอบคลุม journey | FR-01–03, FR-04–10 (ผ่าน API ของแต่ละ feature) |

**Dependency:** F-07 → F-01 → F-02 → F-03 → F-04 → F-05 → F-06 และ F-08 ทำคู่ขนาน

**ผลลัพธ์ที่ถือว่าเสร็จ (completion outcome):**
- release บน `main` พร้อม tag ที่รันในเครื่องได้ตาม README
- journey: PM สร้างแม่แบบ → Participant ตั้งเป้า → บันทึกรายวัน → ดูความคืบหน้าและประวัติที่บันทึกไว้
- กรณีปฏิเสธตามกฎ (บันทึกซ้ำวันเดียวกัน) และกรณีต้องห้าม (PM อ่านข้อมูลของ Participant) พร้อมเทสต์
- เทสต์อัตโนมัติผ่านและเก็บผลผูกกับ commit; Issue/PR ที่เพื่อน review แล้ว

**ทำไม Sprint 1 ขนาดนี้ทำได้จริง:** เลือกกฎ 1 entry ต่อวันและหน่วยเดียว (นาที) ไม่มีการแก้ไขข้อมูลหลังบันทึก และทิ้งการสมัครสมาชิกไว้นอกขอบเขต ทำให้ domain slice มีแค่ 4 feature ต่อกัน ส่วน F-02, F-07, F-08 เป็นงานพื้นฐานขนาดเล็ก

**แผนรายวันของ Sprint 1** (ปรับได้):

| วันที่ | งาน |
|---|---|
| 2–3 พ.ย. | ยืนยัน SRS, ทำ Part B/D, ร่าง SDS, สร้าง repo และ board |
| 3–5 พ.ย. | Workshop, SDS ให้เสร็จ, contract ของ F-07/F-01/F-02/F-03 (commit แยกก่อนโค้ด) |
| 4–6 พ.ย. | implement F-07, F-01, F-02, F-03 แบบ TDD |
| 5–7 พ.ย. | contract และ implement F-04, F-05, F-06 |
| 7 พ.ย. | integration test บน staging, release PR เข้า `main`, tag |
| 8 พ.ย. | เก็บหลักฐาน รวม PDF ส่ง |

## 3. Sprint 2: ขยายแกนหลัก

**เป้าหมาย:** เพิ่มความสามารถในการแก้ไขข้อมูลโดยไม่ทำให้กฎเดิมพัง และให้ผลิตภัณฑ์พร้อมส่งมอบ

| Feature | ชื่อ | Requirement หลัก |
|---|---|---|
| F-09 | แก้ไข/archive แม่แบบ | FR-11 |
| F-10 | แก้ไขเป้าหมาย | FR-12 |
| F-11 | แก้ไข/ลบ entry | FR-13 |
| F-12 | พื้นฐานด้านประสิทธิภาพ | NFR-09 |
| F-16 | Container (ผ่าน Lab 5) | NFR-10 |

**Dependency:** F-09 ต้องมี F-03/F-04, F-10 ต้องมี F-04/F-06, F-11 ต้องมี F-05, F-12 ต้องมี F-06

**ผลลัพธ์ที่ถือว่าเสร็จ:** ทุก feature ข้างต้นมี contract ก่อน implement, เทสต์ผ่าน, review และ integrate แล้ว, regression ของ Sprint 1 ยังผ่าน (โดยเฉพาะ BR-01/02/03 และ BR-08), deploy ผ่าน pipeline จาก Lab 5

**ข้อควรระวังเรื่องเวลา:** ช่วงนี้ตรงกับ Lab 5 (ส่ง 15 พ.ย.), Lab 6 (22 พ.ย.), Lab 7 (29 พ.ย.) จึงวางงาน Sprint 2 ให้เล็กและเสร็จเร็ว เพื่อเหลือแรงให้ lab ซึ่งใช้ผลิตภัณฑ์ตัวเดียวกัน หลักฐานของ lab ต้องแยกจาก feature ปกติให้ชัด

| ช่วง | งานหลัก |
|---|---|
| 9–15 พ.ย. | Lab 5 (Docker, CI, GCP) + contract ของ F-09, F-10, F-11 |
| 16–22 พ.ย. | implement F-11, F-10; Lab 6 (UAT) และแก้ defect ที่รับ |
| 23–29 พ.ย. | implement F-09, F-12; Lab 7 (change); รวม release candidate |

## 4. Sprint 3: ทำให้ครบและ hardening

**เป้าหมาย:** เพิ่ม feature ที่เหลือ รวมทุกอย่าง ตรวจจับและแก้ defect ให้ผลิตภัณฑ์พร้อม release สุดท้าย

| Feature | ชื่อ | Requirement หลัก | เป้าหมายที่ 29 พ.ย. |
|---|---|---|---|
| F-13 | Streak | FR-14 | **implement และเทสต์แล้ว** (workflow Sprint 3 อย่างน้อย 1 อย่างที่ Deliverable 2 ต้องมี) |
| F-14 | สรุปและการกรอง | FR-15 | มี contract แล้ว เริ่ม implement |
| F-15 | ตารางเตือน | FR-16 | มี contract แล้ว |
| – | Hardening | – | รวม error handling, การใช้งานง่าย, regression, แก้ defect |

**Dependency:** F-13 ต้องมี F-05/F-11, F-14 ต้องมี F-06/F-13, F-15 ต้องมี F-04

**ผลลัพธ์ที่ถือว่าเสร็จ (13 ธ.ค.):** ทุก requirement ใน SRS มีสถานะและหลักฐานการตรวจสอบ, ผลิตภัณฑ์ที่ deploy แล้วผ่านเทสต์ regression, defect วิกฤตที่รับมาแล้วถูกแก้, รายงาน PDF + วิดีโอ demo

| ช่วง | งานหลัก |
|---|---|
| ภายใน 29 พ.ย. | F-13 เสร็จ, contract ของ F-14/F-15, รายการงานที่เหลือพร้อมผู้รับผิดชอบ |
| 30 พ.ย. – 11 ธ.ค. | ช่วงสอบ: ทำ F-14, F-15 ตามแผนที่ยืดหยุ่น |
| 12–13 ธ.ค. | ตรวจสุดท้าย, วิดีโอ, PDF, ส่ง |

**สถานะ ณ 29 พ.ย. 2026 (Deliverable 2)**

| Feature | เป้าหมายที่ 29 พ.ย. | สถานะจริง | หลักฐาน |
|---|---|---|---|
| F-13 | implement และเทสต์แล้ว | ✅ merge เข้า `sprint-3-staging` แล้ว รอ release Sprint 3 | contract PR #53, Issue #54, PR #55 |
| F-14 | มี contract แล้ว เริ่ม implement | contract v1.1 merge แล้ว; implement ยังไม่เริ่ม (เริ่มหลังส่ง D2) | PR #57 |
| F-15 | มี contract แล้ว | ✅ contract v1.0 merge แล้ว | PR #56 |

**งานที่เหลือของ Sprint 3 และผู้รับผิดชอบ**

| งาน | ผู้ทำ | ผู้ review | branch / อ้างอิง | ช่วงเวลา |
|---|---|---|---|---|
| สร้าง Issue F-14 และ implement F-14 (เทสต์ RED → GREEN, API + UI, หลักฐาน, contract ใส่เลข Issue) | Alongkron1234 | atiwit | `feature/f14-summary-filter-impl` | 30 พ.ย. – 11 ธ.ค. |
| สร้าง Issue F-15 และ implement F-15 (migration 003, API + UI, หลักฐาน) | atiwit | Alongkron1234 | `feature/f15-reminders-impl` | 30 พ.ย. – 11 ธ.ค. |
| ตัดสินใจว่าจะเพิ่ม endpoint ของ Sprint 2–3 ใน `npm run perf` หรือไม่ (ค้างจาก §7, 28 พ.ย.) | atiwit | Alongkron1234 | F-12 | ก่อน release Sprint 3 |
| แก้แถว Lab 6 ใน `ai-use-declaration.md` ที่อ้างไฟล์ `docs/labs/lab-06/README.md` ซึ่งยังไม่มีใน repo | atiwit | Alongkron1234 | – | ก่อนส่ง D2 |
| ตรวจและปิด Issue #23 (Lab 5 Ep.9) | atiwit | – | Issue #23 | ก่อน release Sprint 3 |
| Hardening: regression ทั้ง suite, แก้ defect, ตรวจ deploy | ทั้งสองคน | สลับกัน | `sprint-3-staging` | 30 พ.ย. – 11 ธ.ค. |
| release Sprint 3 เข้า `main` (tag, deploy, ปิด Issue #54 และ Issue ของ F-14/F-15) | Alongkron1234 | atiwit | release PR | 12–13 ธ.ค. |
| วิดีโอ demo และรายงาน PDF สุดท้าย | ทั้งสองคน | – | – | 12–13 ธ.ค. |

## 5. ตารางครอบคลุม feature ต่อ sprint

| Sprint | Feature | จำนวน |
|---|---|---|
| 1 | F-01, F-02, F-03, F-04, F-05, F-06, F-07, F-08 | 8 |
| 2 | F-09, F-10, F-11, F-12 (+ F-16 ผ่าน Lab 5) | 4 (+1) |
| 3 | F-13, F-14, F-15 | 3 |
| รวม | F-01 ถึง F-16 ครบ ไม่ซ้ำ ไม่ตกหล่น | 16 |

## 6. ความเสี่ยงและการรับมือ

| ความเสี่ยง | ผลกระทบ | การรับมือ |
|---|---|---|
| Sprint 1 ใหญ่เกินเวลา (เหลือประมาณ 6 วัน) | ส่ง D1 ไม่ครบ | ตัดการตกแต่ง UI ก่อนตัดเทสต์/หลักฐาน; ยึด journey ขั้นต่ำและกฎ 1 entry ต่อวัน |
| Lab 5–7 กินเวลาช่วง Sprint 2 | Sprint 2 ไม่เสร็จที่ 29 พ.ย. | ทำ contract ล่วงหน้า; แยกงาน lab ออกจาก feature; ไม่ย้าย feature Sprint 2 ไปไว้ Sprint 3 โดยไม่ผ่านการอนุมัติ |
| ช่วงสอบ (1–11 ธ.ค.) | Sprint 3 ช้า | ให้ F-13 เสร็จก่อน 29 พ.ย.; เหลือ F-14, F-15 ที่เล็กและแยกอิสระ |
| กฎเดิมพังหลังเพิ่มการแก้ไข | defect ย้อนหลัง | regression test บังคับสำหรับ BR-01/02/03/08 และ NFR-01 ทุกครั้งที่เพิ่ม endpoint |
| เพื่อนร่วมทีมไม่เข้าใจงานบางส่วน | คะแนนส่วนร่วมและการสุ่มถาม | สลับคนเขียน/review ทุก feature; บันทึกงานคู่ใน Issue/PR |

## 7. การเปลี่ยนแปลงแผน

| วันที่ | การเปลี่ยนแปลง | เหตุผล | ผลกระทบ |
|---|---|---|---|
| 7 พ.ย. 2026 | เพิ่มงาน UI-01 (issue #6) ใน Sprint 1 และกำหนด frontend เป็น React + Vite | สเปก Sprint 1 ต้องมี journey UI → API → DB แผนเดิมไม่มีงาน UI | ไม่เพิ่ม requirement; เพิ่มงาน 1 รายการ ตัดการตกแต่ง UI ก่อนตัดเทสต์ตามข้อ §6; เหตุผลเลือก stack อยู่ใน `system-sds.md` §1.2 |
| 27–28 พ.ย. 2026 | F-09, F-10, F-11 รวม UI (หน้าจอแก้ไข/ลบ/archive) ใน feature เดียวกัน พร้อม AC และ TEST ของ UI | สเปกต้องการ journey UI → API → DB ของงานแก้ไขข้อมูล ไม่ใช่แค่ API | เพิ่มงานต่อ feature แต่ไม่เพิ่ม feature; มี screenshot เป็นหลักฐานของ TEST-F09-10, TEST-F10-10, TEST-F11-10 |
| 28 พ.ย. 2026 | เพิ่ม Issue #42 (แก้บั๊ก F-04: `target_minutes` เกินช่วง INTEGER ทำให้ตอบ 500) เป็นงานแยกใน Sprint 2 (PR #47) | เป็นบั๊กของ F-04 และ F-10 (แก้ไขเป้าหมาย) ต้องใช้กฎเพดานเดียวกัน จึงแก้ก่อน | ไม่เพิ่ม requirement; เพิ่มเพดาน 350400 และเทสต์ ใช้ร่วมกับ F-10 |
| 28 พ.ย. 2026 | ข้อความใน UI ทั้งหมดเป็นภาษาอังกฤษ (contract F-09 v1.2, F-10 v1.2, F-11 v1.3 แก้ตาม) | ผล review PR #46 | ไม่กระทบ requirement |
| 28 พ.ย. 2026 | F-12 มีรายการ endpoint 8 รายการ (login, me, templates, goals, entries, progress) ยังไม่รวม endpoint ใหม่ของ F-09/F-10/F-11 (contract F-12 S-2) | F-12 ไม่ควรรอ feature อื่นเสร็จ | NFR-09 วัดครบ endpoint หลักของ Sprint 1 แล้ว; การเพิ่ม endpoint ของ Sprint 2 รอตัดสินใจก่อน release หรือย้ายไป Sprint 3 |
| 28 พ.ย. 2026 | ตั้งชื่อ tag ของ release Sprint 2 เป็น `v2.0-sprint2` (ต่อจาก `v1.0-sprint1`) | ใช้รูปแบบเดียวกับ Sprint 1 และกรอกใน DoD ของ contract ก่อน release | ใช้ติด tag หลัง release PR เข้า `main` |
| 29 พ.ย. 2026 | F-14 ยังไม่เริ่ม implement ที่ 29 พ.ย. (แผน §4 ตั้งไว้ว่า "เริ่ม implement") เพราะ contract v1.1 เพิ่ง merge วันนี้หลัง review หนึ่งรอบ | เลือกให้ contract ถูกต้องก่อนเริ่มเขียนเทสต์ | implement F-14 ย้ายไปช่วง 30 พ.ย. – 11 ธ.ค. ตามตารางงานที่เหลือใน §4; ไม่เปลี่ยน requirement |
