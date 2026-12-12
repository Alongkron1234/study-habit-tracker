# คำประกาศการใช้ AI

ตามสเปก CPE 334 หัวข้อ 8.4 ระบุเครื่องมือและงานที่ AI ช่วย ไม่แนบ transcript
อัปเดตล่าสุด: 2026-11-29 (Deliverable 2: ส่วนของ Alongkorn และ atiwit)

## วิธีที่ทีมใช้ AI

- ให้ AI ทำงานบน **Issue ที่มีขอบเขตชัดเจน** โดยส่ง contract (Feature SDS, AC, STS, DoD) หรือเอกสารที่เกี่ยวข้องให้ก่อน
- ลำดับเดียวกับงานที่ไม่ใช้ AI: contract commit แยกก่อน → เทสต์ที่ fail (บันทึกหลักฐาน red) → โค้ดจนผ่าน (บันทึกหลักฐาน green)
- ตรวจ output เอง ทั้งการอ่านโค้ดและเอกสาร รันเทสต์ และลองใช้งานหน้าเว็บ ก่อน commit หรือ push
- ทุก PR เข้า `sprint-1-staging`, `sprint-2-staging` และ `sprint-3-staging` ให้เพื่อนอีกคน review และ approve ก่อน merge
- ยึดผลรันเทสต์ที่ผูกกับ commit และ review ใน PR เป็นหลักฐาน ไม่ใช้คำยืนยันของ AI อย่างเดียว

## Alongkorn Kaewprom 67070501050, GitHub: Alongkron1234

โมเดล: Sonnet 5.5, effort: medium (Sprint 1–3); Opus 5.5 (Sprint 3 ตั้งแต่ review PR #57)

| เครื่องมือ | งานที่ AI ช่วย | สิ่งที่ตรวจ/แก้ก่อนรับ |
|---|---|---|
| Claude (แชท) | ร่าง SRS v0.2, feature inventory, traceability, แผน 3 sprint (Part A, B, D) | อ่านและตกลง decision ร่วมกันกับเพื่อน แก้ตามความเหมาะสมของทีม |
| Claude Code | Issue #2 / PR #7: contract, เทสต์, โค้ด และหลักฐาน red/green ของ F-01 (auth) และ F-02 (สิทธิ์, error ปลอดภัย) | รันเทสต์เอง (red: 29 fail → green: 44/44 ผ่าน); แก้ตาม review ของ atiwit (log เฉพาะ error 5xx, ปรับคอมเมนต์) |
| Claude Code | Issue #3 / PR #9: contract, เทสต์, โค้ด และหลักฐานของ F-03 (แม่แบบ) และ F-04 (เป้าหมาย) | รันเทสต์เอง (red: 90 fail, 46 pass → green: 136/136 ผ่าน); ตัดสินใจกฎใน contract (S-1 ถึง S-11) ร่วมกับ AI; atiwit review |
| Claude Code | Part C (System-Level SDS), อัปเดตสถานะใน README/SDS/traceability/plan, ร่างตาราง contributions และไฟล์นี้ | อ่านเทียบกับโค้ดจริง; ลองทำตาม README บนเครื่องสะอาดและพบว่าคำสั่ง DROP DATABASE ใช้ไม่ได้ จึงแก้; เลือก stack (React + Vite) เองพร้อมเหตุผลใน §1.2 ของ SDS |
| Claude Code | ช่วย review PR ของเพื่อน (#5, #10, #11): อ่านโค้ด รันเทสต์ ชี้ประเด็น ร่างคอมเมนต์ และทดสอบ UI กับ backend จริง | รันเทสต์และกดทดสอบเอง ตัดสินใจเองว่าจะ approve หรือขอแก้ และพิมพ์คอมเมนต์บน GitHub เอง |
| Claude Code | Sprint 2 / Issue #40 / PR #46: contract, เทสต์ (RED), โค้ด API + UI และหลักฐานของ F-11 (แก้ไข/ลบ entry) | รันเทสต์เอง (red: 38 fail → green: backend 217 ผ่าน, frontend 26 ผ่าน) และกดทดสอบบนเบราว์เซอร์จริงพร้อม screenshot; แก้ตาม review ของ atiwit (ใช้ `todayBangkok()` จุดเดียว, ข้อความ UI เป็นภาษาอังกฤษ) และตัดสินใจเองว่าข้อไหนของ review ถูกหรือไม่ต้องแก้ |
| Claude Code | Sprint 2 / Issue #42 / PR #47: แก้บั๊ก `POST /api/goals` ตอบ 500 เมื่อ `target_minutes` เกินช่วง INTEGER (เพิ่มเพดาน 350400 พร้อมเทสต์ RED/GREEN) | รันเทสต์เอง ตรวจเลขเพดาน (960 นาที × 365 วัน) กับกฎใน contract และข้อความ error ที่ผู้ใช้เห็น |
| Claude Code | Sprint 2 / Issue #43 / PR #48: contract, เทสต์, โค้ด API + UI และหลักฐานของ F-10 (แก้ไขเป้าหมาย: `target_minutes`, `end_date`) | รันเทสต์เอง (red: 55 fail → green: backend 280 ผ่าน, frontend 36 ผ่าน); ตัดสินใจกฎใน contract ร่วมกับ AI (เช่น UPDATE คำสั่งเดียวกันเป้าหมายที่สิ้นสุดแล้ว, ลำดับตรวจ error); กดทดสอบบนเบราว์เซอร์จริงพร้อม screenshot |
| Claude Code | Sprint 2 / Issue #44 / PR #49: contract, เทสต์, โค้ด API + UI และหลักฐานของ F-09 (แก้ไข/archive แม่แบบ) | รันเทสต์เอง (red: 62 fail → green: backend 342 ผ่าน, frontend 46 ผ่าน); ทดสอบบนเบราว์เซอร์จริงว่าหลัง archive แม่แบบ เป้าหมายเดิมของ Participant ยังเปิดและบันทึก entry ได้ |
| Claude Code | Sprint 2 / PR #50 (ของ atiwit): ดึง branch มารันเทสต์และ `npm run perf` บน macOS, ตรวจ exit code, การล้างข้อมูล และการไม่ใช้ `DATABASE_URL`, ร่างคอมเมนต์ review | รันเองทั้งหมดและยึดผลที่รันได้จริง; พิมพ์คอมเมนต์และกด Approve บน GitHub เอง |
| Claude Code | ปิด Sprint 2: อัปเดต contributions, AI declaration, traceability, plan §7, DoD ของ contract และรัน `npm run perf` บน release candidate เพื่อบันทึกหลักฐาน | ตรวจตัวเลข PR, SHA และผลรันกับ GitHub และผลรันจริงก่อน commit |
| Claude Code | Sprint 3 / PR #53 (ของ atiwit): อ่าน contract F-13 เทียบกับโค้ด F-05/F-11 และชี้ประเด็น (ตัดสิน ended จาก `end_date`, id 10 หลัก) | ตัดสินใจเองว่าจะ approve และแก้ประเด็นเป็น v1.1 ตอน implement |
| Claude Code | Sprint 3 / Issue #54 / PR #55: เทสต์ (RED), `computeStreak` และ `GET /api/goals/:id/streak`, UI Current/Longest streak และหลักฐานของ F-13 | รันเทสต์เอง (red: backend 21 fail, UI 4 fail → green: backend 384 ผ่าน, frontend 50 ผ่าน) และกดทดสอบบนหน้าเว็บจริงพร้อม screenshot; ตอนทดสอบพบว่าค่าที่คาดไว้ใน TEST-F13-11 ผิด (Longest ต้องเป็น 1 day) จึงแก้ contract เป็น v1.2 แทนการแก้โค้ด |
| Claude Code | Sprint 3 / PR #56: ร่าง contract F-15 ตารางเตือน (FR-16) v1.0 | ตัดสินใจกฎเอง เช่น slot รายสัปดาห์, ห้ามซ้ำ → 409, goal ที่จบแล้วอ่านอย่างเดียว, ไม่ส่งการแจ้งเตือนจริง; atiwit review |
| Claude Code | Sprint 3 / PR #57 (ของ atiwit): ตรวจ contract F-14 ทั้งตัวเลขในตัวอย่าง เทสต์ และวันในสัปดาห์ ชี้ precondition ที่ชน `uq_goals_active` และข้อความ UI ที่ยังไม่แปล | ตัดสินใจเองให้เพื่อนแก้ก่อน merge (Request changes) แล้วตรวจ diff ของ v1.1 ก่อน Approve; ตกลงกันว่าเลข Issue ไม่ต้องมีก่อน merge contract (ใส่ตอนเริ่ม implement แบบ F-13) |
| Claude Code | ซิงก์เอกสาร Sprint 3 สำหรับ Deliverable 2 (traceability, contributions, ไฟล์นี้, plan) | ตรวจเลข PR, ผู้ review และ SHA กับ GitHub และไฟล์หลักฐานก่อน commit |

## Atiwit Thongngoen 67070501048, GitHub: atiwit

model: Claude 3.7 Sonnet / Claude 3.5 Sonnet / Gemini 2.5 Flash, เครื่องมือ: Antigravity (Coding Assistant) (Sprint 1)
โมเดล: Opus 5.5, เครื่องมือ: Claude Code (Sprint 2)

| เครื่องมือ | งานที่ AI ช่วย | สิ่งที่ตรวจ/แก้ก่อนรับ |
|---|---|---|
| Antigravity (Claude Sonnet 3.5) | Issue #1 / PR #5: วางโครงฐานข้อมูล Initial schema, Migration script, Seed data, README และไฟล์ตัวอย่าง environment (F-07, F-08) | ตรวจสอบ SQL constraint (`uq_habit_entries_goal_date`, `uq_goals_active`) และทดสอบรัน seed ให้ idempotent |
| Antigravity (Claude Sonnet / Gemini) | Issue #4 / PR #10: Contract, เทสต์ TDD, โค้ด Backend และหลักฐาน red/green ของ F-05 (บันทึกรายวัน) และ F-06 (ความคืบหน้าและประวัติ) | ตรวจสอบการแปลง PostgreSQL error 23505 เป็น HTTP 409, ตรวจสูตรคำนวณเปอร์เซ็นต์ capped 100%, ตรวจการนับวันย้อนหลัง 7 วันเทียบ `todayBangkok()`, รันเทสต์ 171/171 ผ่านจริงก่อน commit |
| Antigravity (Claude Sonnet / Gemini) | Issue #6 / PR #11: Contract, โครงสร้าง React + Vite SPA, API Client กลาง, AuthContext, ProtectedRoute, และหน้าจอครบ Journey (Templates, Goals, Entries, Progress) | ตรวจสอบการไม่เก็บ Token ใน LocalStorage (ใช้ HTTP-only session cookie), แก้ไขแยก 401 ออกจาก network error, ตัดฟิลด์ email ที่ไม่มีจริงออก, แก้ Bug redirect ข้าม role (TEST-UI-09), รัน Vitest 12/12 ผ่านครบ |
| Antigravity (แชท) | อัปเดต Traceability Matrix, ตรวจสอบ Definition of Done ของ Sprint 1, และร่างเอกสารคำประกาศการใช้ AI | ตรวจสอบความสอดคล้องระหว่าง Git commit hash กับเลข AC/TEST ในเอกสารจริงทุกจุด |
| Claude Code | Sprint 2 / Issue #45 / PR #50: เทสต์ (RED), สคริปต์ `npm run perf` (`perf-lib.js`, `perf-baseline.js`), README, traceability NFR-09, contract v1.2 และหลักฐานของ F-12 (performance baseline) | รันเทสต์เอง (red: 4 fail, 342 pass → green: 14 suites, 357/357 ผ่าน) และรัน `npm run perf` เอง (PASS 8/8, p95 สูงสุด 55.1 ms); ตัดสินใจเองเรื่องการเปลี่ยน contract เป็น v1.2 (`before` ที่อยู่นอกช่วงจับเวลาสำหรับ E8, ตรวจ stderr เฉพาะบรรทัด `[perf]` เพราะ Node 25 พิมพ์ DEP0169); ตรวจว่าสคริปต์ลบเฉพาะผู้ใช้ `perf_` และไม่อ่าน `DATABASE_URL`; Alongkorn review และ approve |
| Claude Code | Lab 6: ร่าง workbook UAT ได้แก่ ขอบเขต บัญชี การเตรียมข้อมูล และ UAT-01 ถึง UAT-06 (workbook ฉบับที่ส่งอยู่ในรายงาน Lab 6 ที่ส่งใน LEB2, Part A หน้า 4–12; ไม่ได้ commit เป็นไฟล์ใน repo) | ตรวจขั้นตอนและค่าที่คาดหวังกับระบบจริง; ผลทดสอบ ข้อบกพร่อง และการลงนามต้องมาจากการทดสอบจริงของผู้ทดสอบเท่านั้น ไม่ให้ AI กรอก |
| Claude Code | Final UAT re-test (PR #70): ร่างชุดเอกสาร `docs/labs/lab-06/final-retest.md` (ส่วน B, เคสใหม่ UAT-R01–R09) และหลังได้ผลจากทีม SO คัดลอกผลของผู้ทดสอบลงตาราง, ผูกเคสกับ requirement ใน traceability §6 และดึงผลเทสต์ ownership จาก CI ของ `d5b63aa` | ผลทดสอบทั้งหมดมาจากทีม SO; AI คัดลอกตามต้นฉบับโดยไม่แก้เนื้อหา และเก็บไฟล์ต้นฉบับไว้ที่ `SO-UAT-evidence/SO-final-retest-results.md`; AI สุ่มเปิดภาพหลักฐาน 5 ภาพเทียบกับผลที่เขียน; atiwit ตรวจ diff และ Alongkorn review PR ก่อน merge |

## ความรับผิดชอบ

ทั้งสองคนรับผิดชอบความถูกต้องของผลงานทั้งหมด ทั้งในส่วนที่ทำเองและส่วนที่ AI ช่วย อธิบายการออกแบบ เทสต์ และพฤติกรรมของเว็บไซต์ได้
