# Lab 7: การวิเคราะห์ผลกระทบของ change request #60 (BR-01 สะสมนาที)

**Issue:** #60 | **อนุมัติโดย:** @atiwit (29 พ.ย. 2026) | **ผู้เขียน:** @Alongkron1234 | **เวอร์ชัน:** 1.0 | **วันที่:** 29 พ.ย. 2026

## 1. กฎเดิมและกฎใหม่

| | กฎ |
|---|---|
| เดิม (SRS v0.2 BR-01, contract F-05 v1.0 S-4) | หนึ่ง goal มีได้ไม่เกิน 1 entry ต่อวันที่ การบันทึกซ้ำวันเดียวกันถูกปฏิเสธ (409) และไม่เก็บอะไรเพิ่ม รวมถึงกรณีส่งพร้อมกัน |
| ใหม่ (SRS v0.3 BR-01, contract F-05 v1.1 S-4) | หนึ่ง goal ยังมี 1 entry ต่อวันที่ การบันทึกซ้ำวันเดียวกันบวกนาทีเข้า entry ของวันนั้น (200) ยอดรวมของวันต้องไม่เกิน `max_value` ของแม่แบบ ถ้าเกิน → 400 และข้อมูลไม่เปลี่ยน |

## 2. เวอร์ชันที่เกี่ยวข้อง

| รายการ | ค่า |
|---|---|
| Baseline ที่ยอมรับใน Sprint 1 (มีกฎเดิม) | tag `v1.0-sprint1` (33e6995) |
| โค้ดก่อนเปลี่ยน | `sprint-3-staging` f03b819 (ส่วน POST ใน `entries.js` ไม่เปลี่ยนตั้งแต่ Sprint 1) |
| Release ที่ deploy อยู่ก่อนเปลี่ยน | `main` f471ee3 (tag `v2.5-d2`) |
| งานระหว่างนั้นที่ไม่เกี่ยวกับ change นี้ | F-09 ถึง F-13 (Sprint 2 และ 3) เพิ่ม endpoint อื่นในไฟล์เดียวกัน (PATCH, DELETE, streak) ไม่ได้แก้ส่วน POST |

## 3. ตารางผลกระทบ

| Requirement | Feature | ส่วนของ SRS / Feature SDS / System SDS | AC | STS | โมดูลโค้ด | ผลกระทบ |
|---|---|---|---|---|---|---|
| BR-01, FR-08 | F-05 | SRS §5 FR-08, §6 BR-01, §10 D-02; F-05 contract §1 S-4, §2 API | AC-F05-02 (แก้) | TEST-F05-02a (แก้), 02c (ใหม่) | `backend/src/routes/entries.js` (POST) | **เปลี่ยน**: ซ้ำวัน 409 → บวกนาที 200 |
| BR-01, BR-02 | F-05 | F-05 contract §1 S-4, S-12, §2 ข้อความ fields | AC-F05-07 (ใหม่) | TEST-F05-08a, 08b (ใหม่) | `entries.js` (เงื่อนไขเพดานใน SQL) | **เพิ่ม**: เพดานรายวัน = `max_value` |
| NFR-05 | F-05 (พึ่ง F-07) | SRS §7 NFR-05, §9 A-04 | AC-F05-08 (ใหม่) | TEST-F05-02b (แก้), 08c (ใหม่) | `entries.js` (upsert คำสั่งเดียว) | **เปลี่ยน**: พร้อมกันแล้วต้องบวกครบ ไม่เกินเพดาน ไม่มี 500 |
| FR-08 (UI) | UI-01 / F-05 | F-05 contract §2 UI | AC-F05-10 (ใหม่) | TEST-F05-UI-01 ถึง 03 (ใหม่) | `frontend/src/pages/GoalDetailPage.jsx`, `frontend/src/lib/messages.js` | **เปลี่ยน**: ข้อความหลังบันทึก, ข้อความเกินเพดาน, ข้อความ 409 |
| BR-06, FR-09, FR-10 | F-06 | ไม่เปลี่ยน | AC-F05-09 | TEST-F05-08d + TEST-F06-01a–c, 02 เดิม | `entries.js` (progress, list) | **คงเดิม**: SUM และรายการยังได้วันละ 1 แถว |
| FR-14 | F-13 | ไม่เปลี่ยน | AC-F05-09 | TEST-F05-08d + TEST-F13-* เดิม | `lib/streak.js` | **คงเดิม**: streak ใช้แค่วันที่ที่มี entry |
| FR-13 | F-11 | ไม่เปลี่ยน (PATCH แก้ยอดรวมของวัน, DELETE ลบทั้งวัน) | AC-F11-* เดิม | TEST-F11-* เดิม | `entries.js` (PATCH, DELETE) | **คงเดิม** |
| BR-05 | F-05 | ไม่เปลี่ยน | AC-F05-05, 09 | TEST-F05-05a/b เดิม, 08e | `entries.js` | **คงเดิม**: goal ended → 409 |
| BR-08, NFR-01 | F-02, F-05 | ไม่เปลี่ยน | AC-F05-06, 09 | TEST-F05-06a/b, 07 เดิม, 08e, rbac.test.js | middleware `auth.js` | **คงเดิม**: 401, 403, 404 |
| BR-02, BR-03 | F-05 | ไม่เปลี่ยน (ใช้กับแต่ละคำขอ) | AC-F05-03, 04 | TEST-F05-03*, 04* เดิม | `lib/validate.js` | **คงเดิม** |
| NFR-04, NFR-05 (DB) | F-07 | F-07 contract (constraint) ไม่เปลี่ยน | AC-F07-02 | TEST-F07-02b เดิม | `migrations/001_initial_schema.sql` | **คงเดิม**: constraint ยังปฏิเสธ INSERT ตรงที่ซ้ำ |
| NFR-09 | F-12 | ไม่เปลี่ยน | AC-F12-* | TEST-F12-* | `scripts/perf` | **คงเดิม**: สคริปต์ลบ entry ก่อน POST ทุกครั้ง จึงยังได้ 201 |

**ไม่เกี่ยวข้อง (พร้อมเหตุผล)**
- Migration และข้อมูลเดิม: ไม่มี เพราะยังเก็บวันละ 1 แถวและ constraint เดิมรองรับอยู่แล้ว ข้อมูลเดิมทุกแถวถูกต้องตามกฎใหม่ (ค่า ≤ `max_value` อยู่แล้วตาม BR-02)
- Role ใหม่หรือสิทธิ์ใหม่: ไม่มี ใช้ middleware เดิม
- Endpoint ใหม่: ไม่มี เปลี่ยนเฉพาะผลของ `POST /api/goals/:id/entries`
- F-03, F-04, F-09, F-10 (แม่แบบและเป้าหมาย): ไม่แตะ entry

## 4. พฤติกรรมที่ต้องคงเดิม และเทสต์ที่ป้องกัน

| พฤติกรรมเดิม | เทสต์ regression |
|---|---|
| ค่าของแต่ละคำขอต้องอยู่ในช่วงแม่แบบ และวันที่ตาม BR-03 | TEST-F05-03a/b, 04a–f (`entries.test.js`) |
| goal ended รับ entry ไม่ได้ | TEST-F05-05a/b, 08e |
| ไม่ login 401, PM 403, goal คนอื่น 404 | TEST-F05-06a/b, 07, 08e, `rbac.test.js` |
| progress, ประวัติ | TEST-F06-01a–c, 02, 03a/b, 08d |
| streak | `streak.test.js`, `streak-api.test.js`, 08d |
| แก้และลบ entry | `entry-edit.test.js`, `entry-edit.test.jsx` |
| constraint วันละ 1 แถว | TEST-F07-02b (`persistence.test.js`) |

ชุดที่รันเป็น regression: backend `npm test` ทั้งชุด (16 ชุดเดิม + ชุดใหม่) และ frontend `npm test` ทั้งชุด ไม่ลบหรือปิดเทสต์เก่า เทสต์ที่เปลี่ยนผลที่คาดไว้มีแค่ TEST-F05-02a และ 02b เพราะกฎ BR-01 เปลี่ยนโดยตรง (บันทึกไว้ใน contract F-05 v1.1)

## 5. ลำดับงาน

1. Issue #60 และการอนุมัติ (เสร็จ)
2. แก้ SRS v0.3, contract F-05 v1.1, เอกสารนี้ แล้ว PR ให้ @atiwit review ก่อนเขียนโค้ด
3. RED: เทสต์ตาม §4 ของ contract รันบนโค้ดก่อนเปลี่ยน (@Alongkron1234)
4. GREEN: implement (@atiwit)
5. Regression, PR เข้า `sprint-3-staging`, release เข้า `main` tag `v2.1-lab7`, deploy
6. ตรวจบนเว็บจริง: บันทึกซ้ำวันเดิมแล้วยอดรวมกัน และเส้นทางเดิม 1 เส้นทาง (@Alongkron1234)
