# Final UAT re-test (Final Delivery) — Results (Part B & Part C)

- **Tested URL:** https://study-habit-111716415181.asia-southeast1.run.app
- **Version:** `v3.0-sprint3` (`main @ d5b63aa`)
- **Tester:** Team SO (Krittaphat)
- **Date/Time:** 2026-12-11 18:05–18:06 +07:00 (Asia/Bangkok)
- **Screenshots folder:** `SO-UAT-evidence/` (`SO-B-1-1.png` .. `SO-UAT-R09-2.png`)

## Part A: Lab 6 Regression (UAT-01 .. UAT-08)
- **Status:** `PENDING` — requires the original Lab 6 workbook (`ตาม workbook Lab 6`) which is not in this workspace.

## Part B: Re-test Defect SO-F01 (Issue #37)

| เคส | ผลจริง | PASS/FAIL | ผู้ทดสอบ | วันเวลา | หลักฐาน |
|---|---|---|---|---|---|
| B-1 | PM login → `/templates` → Logout → Participant login redirected to `/dashboard` (not `/unauthorized`) | PASS | Krittaphat (Team SO) | 2026-12-11 18:05:31 +07:00 | `SO-B-1-1.png` |
| B-2 | Logged out → `/templates` redirected to `/login` → Participant login redirected to `/dashboard` | PASS | Krittaphat (Team SO) | 2026-12-11 18:05:33 +07:00 | `SO-B-2-1.png` |
| B-3 | Participant on `/goals` → Logout → PM login redirected to `/dashboard` | PASS | Krittaphat (Team SO) | 2026-12-11 18:05:35 +07:00 | `SO-B-3-1.png` |
| B-4 | PM on `/templates` → Logout → PM login again returned to `/templates` | PASS | Krittaphat (Team SO) | 2026-12-11 18:05:37 +07:00 | `SO-B-4-1.png` |

## Part C: New Features After Lab 6 (UAT-R01 .. UAT-R09)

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
