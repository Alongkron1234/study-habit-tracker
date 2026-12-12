# Study Habit Tracker

โปรเจกต์กลุ่มวิชา CPE 334 (ภาคเรียน 1/2026) — ธีม 8: Habit and Activity Tracking System
ระบบบันทึกนิสัยการอ่านหนังสือรายวัน (นาทีต่อวัน) สำหรับ Participant และให้ Program Manager กำหนดแม่แบบกิจกรรม

**ทีม:** นายอติวิชญ์ ถุงเงิน 67070501048, นายอลงกรณ์ แก้วพรหม 67070501050

## สถานะ

| รายการ | สถานะ |
|---|---|
| Release ล่าสุด | `v3.0-sprint3` (`main` @`d5b63aa`) |
| Feature | Sprint 1–3 (F-01 ถึง F-15 และ UI-01) release แล้ว |
| เทสต์อัตโนมัติ | backend 484, frontend 67 ผ่านทั้งหมดที่ `d5b63aa` |
| Deploy | Cloud Run + Cloud SQL: https://study-habit-111716415181.asia-southeast1.run.app (URL อีกแบบของ service เดียวกัน: https://study-habit-d2p2wkaucq-as.a.run.app) |
| UAT อิสระของ release ล่าสุด | ทีม SO ทดสอบ `v3.0-sprint3` ผ่าน 21/21 (Lab 6 regression 8/8, SO-F01 re-test 4/4, เคสใหม่ 9/9), ไม่มี defect ใหม่ — `docs/labs/lab-06/final-retest.md` |
| Defect และ technical debt | `docs/known-defects.md` |

## เอกสาร

| เอกสาร | ตำแหน่ง |
|---|---|
| SRS | `docs/srs.md` |
| Feature inventory | `docs/features.md` |
| Traceability | `docs/traceability.md` |
| System-Level SDS | `docs/system-sds.md` |
| แผน 3 sprint | `docs/sprints/plan.md` |
| Contract ของ Sprint 1–3 | `docs/sprints/sprint-1/`, `sprint-2/`, `sprint-3/` |
| Known defects และ debt | `docs/known-defects.md` |
| หลักฐาน Lab 5–7 | `docs/labs/` |
| ขั้นตอนทำงานของทีม | `docs/workflow.md` |
| การมีส่วนร่วมของทีม | `docs/contributions.md` |
| การใช้ AI | `docs/ai-use-declaration.md` |

## การติดตั้งและรัน (NFR-07: ทำตามได้ภายใน 15 นาทีบนเครื่องสะอาด)

### ความต้องการของระบบ

| รายการ | เวอร์ชันขั้นต่ำ |
|---|---|
| Node.js | 20 LTS ขึ้นไป |
| npm | 10 ขึ้นไป (มาพร้อม Node.js 20) |
| PostgreSQL | 14 ขึ้นไป |

> ** หมายเหตุสำคัญสำหรับการทดสอบ/อัปเดต:**  
> มีการปรับปรุงโครงสร้างใน `001_initial_schema.sql` ให้ตรงตาม SRS ล่าสุดก่อนขึ้น release หากคุณเคยรัน migration ด้วยเวอร์ชันก่อนหน้า จะต้อง **Drop และสร้างฐานข้อมูลใหม่** ก่อนรัน migration เพื่อป้องกัน schema mismatch (เช่น คอลัมน์ `user_id` ใน `habit_entries` ที่ถูกนำออก):
> `DROP DATABASE` รันรวมกับคำสั่งอื่นในหนึ่ง `-c` ไม่ได้ (ฐานข้อมูลถูกรันใน transaction เดียว) จึงต้องแยกเป็นสองคำสั่ง
> ```bash
> psql -U postgres -c "DROP DATABASE study_habit;"
> psql -U postgres -c "CREATE DATABASE study_habit;"
> ```

### ขั้นตอนการติดตั้ง

```bash
# 1. Clone repository
git clone https://github.com/Alongkron1234/study-habit-tracker.git
cd study-habit-tracker/backend

# 2. ติดตั้ง dependency
npm install

# 3. ตั้งค่า environment
#    สร้างไฟล์ .env ในโฟลเดอร์ backend (ห้าม commit ไฟล์ .env เด็ดขาด — NFR-08)
cp ../.env.example .env
# แก้ไขค่าใน .env ให้ตรงกับเครื่องของคุณ โดยเฉพาะ DATABASE_URL และ SESSION_SECRET

# 4. สร้างฐานข้อมูล (ทำครั้งเดียวใน psql)
#    CREATE DATABASE study_habit;

# 5. รัน Database Migration
npm run migrate

# 6. ใส่ข้อมูลตัวอย่าง (seed)
npm run seed

# 7. รันแอป Backend (development mode) — เปิดไว้ใน terminal นี้
npm run dev

# 8. ทดสอบว่าแอปทำงาน
curl http://localhost:3000/health
# ควรได้: {"status":"ok","db":"connected"}

# 9. เปิด terminal ใหม่ แล้วติดตั้งและรัน Frontend (Vite React SPA)
cd <โฟลเดอร์ที่ clone>/study-habit-tracker/frontend
npm install
npm run dev
# เปิดเบราว์เซอร์ที่ http://localhost:5173 (จะ proxy /api ไปยัง backend port 3000)
```

### ลอง login (F-01)

หลัง `npm run seed` แล้ว ลอง login ด้วยบัญชีใน "บัญชีทดสอบ" ด้านล่าง (รหัสผ่านสังเคราะห์ของ seed อยู่ในตารางด้านล่าง):

```bash
# login แล้วเก็บ cookie ไว้ในไฟล์ cookies.txt
curl -i -c cookies.txt -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"participant_bob","password":"Demo@Bob123"}'

# ดูผู้ใช้ปัจจุบัน
curl -b cookies.txt http://localhost:3000/api/auth/me

# logout (ได้ 204 แล้วเรียก /me อีกครั้งจะได้ 401)
curl -i -b cookies.txt -X POST http://localhost:3000/api/auth/logout
```

### รันเทสต์

```bash
# 1. ตั้งค่า test database (ทำครั้งเดียว) — รันจากโฟลเดอร์ backend
cd <โฟลเดอร์ที่ clone>/study-habit-tracker/backend
cp .env.test.example .env.test
# แก้ TEST_DATABASE_URL ใน .env.test ให้ชี้ไปยัง study_habit_test
# สร้าง DB: CREATE DATABASE study_habit_test;

# 2. รัน migration ใน test DB:
DATABASE_URL=<TEST_DATABASE_URL> npm run migrate

# 3. รันเทสต์ทั้งหมด
# Backend (Jest) — ต้องอยู่ในโฟลเดอร์ backend
npm test

# Frontend (Vitest)
cd ../frontend && npm install && npm test
```

### วัดประสิทธิภาพ (F-12, NFR-09)

วัด p95 ของ endpoint หลัก 8 รายการ (login, me, templates, goals, goal, entries, progress, บันทึก entry) กับข้อมูล 1,095 entry เกณฑ์ผ่านคือ p95 < 500 ms

```bash
cd <โฟลเดอร์ที่ clone>/study-habit-tracker/backend
npm run perf
```

- ใช้ **ฐานข้อมูลทดสอบเท่านั้น**: `PERF_DATABASE_URL` หรือ `TEST_DATABASE_URL` (โหลดจาก `backend/.env.test` อัตโนมัติ) สคริปต์ไม่อ่าน `DATABASE_URL` และปฏิเสธการรันถ้าไม่มีสองตัวแรก
- ต้องรัน migration ใน test DB แล้ว (ขั้นตอนที่ 2 ของ "รันเทสต์")
- สคริปต์สร้างผู้ใช้ `perf_` ชั่วคราว แล้วลบออกพร้อม session ของผู้ใช้เหล่านั้นทุกครั้ง (ทั้งกรณีผ่านและไม่ผ่าน) ไม่แตะข้อมูลอื่น
- ปิดงานหนักอื่นระหว่างวัด เพราะผลขึ้นกับโหลดของเครื่อง
- exit code: `0` ผ่าน, `1` มี endpoint ที่ p95 ≥ เกณฑ์, `2` ตั้งค่าผิดหรือ endpoint ตอบ status ผิดคาด
- ปรับได้ด้วย `PERF_REQUESTS` (200), `PERF_WARMUP` (20), `PERF_P95_MS` (500 ใช้เพื่อพิสูจน์ว่าสคริปต์ล้มเหลวได้เท่านั้น ห้ามใช้ปรับเกณฑ์ในหลักฐาน), `PERF_ENV_FILE`
- ไม่รันใน CI (เวลาของ runner แกว่ง); CI รันเฉพาะเทสต์ของสคริปต์ด้วยค่า N น้อย ผลล่าสุดอยู่ที่ `docs/sprints/sprint-2/evidence/F-12-perf-run.txt`

### บัญชีทดสอบ (ข้อมูลสังเคราะห์)

บัญชีด้านล่างสร้างโดย seed script **เพื่อใช้ demo/test บนเครื่องตัวเองเท่านั้น** รหัสผ่านเป็นค่าสังเคราะห์ที่เปิดเผยได้ (ไม่ใช่รหัสจริงของใคร และไม่ใช้ในระบบจริง) เก็บในฐานข้อมูลเป็น bcrypt hash เท่านั้น

| Username | Role | รหัสผ่าน (สังเคราะห์) | หมายเหตุ |
|---|---|---|---|
| `pm_alice` | Program Manager | `Demo@Alice1` | สร้างแม่แบบกิจกรรม |
| `participant_bob` | Participant | `Demo@Bob123` | มีเป้าหมายและ entry ตัวอย่างย้อนหลัง 3 วัน |
| `participant_carol` | Participant | `Demo@Carol1` | มีเป้าหมายและ entry ตัวอย่างย้อนหลัง 3 วัน (ทดสอบ isolation) |

## ขั้นตอนการ release

ดูรายละเอียดที่ `docs/workflow.md` สรุป: Issue → branch จาก `sprint-N-staging` → PR → เพื่อน review → รวมใน staging → release PR เข้า `main` → tag
