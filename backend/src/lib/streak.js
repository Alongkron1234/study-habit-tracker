/**
 * streak.js — F-13 คำนวณ streak ปัจจุบันและยาวที่สุดของ goal หนึ่งอัน (FR-14)
 * Contract: docs/sprints/sprint-3/F-13-streak.md (S-2 ถึง S-7)
 * ฟังก์ชันบริสุทธิ์: รับสตริง YYYY-MM-DD ไม่ใช้ Date ที่ผูกเขตเวลาเครื่อง ไม่แตะฐานข้อมูล
 */
const DAY_MS = 24 * 60 * 60 * 1000;

// เลขวันตามปฏิทิน (UTC) ของสตริง YYYY-MM-DD จึงข้ามเดือน/ปี/29 ก.พ. ได้ถูกต้อง (S-2)
const dayNumber = (ymd) => Math.round(Date.parse(`${ymd}T00:00:00Z`) / DAY_MS);

/**
 * @param {string[]} dates entry_date ของ goal (ไม่ซ้ำตาม BR-01, ลำดับใดก็ได้)
 * @param {string} today วันนี้ตาม Asia/Bangkok
 * @param {string} endDate end_date ของ goal
 * @returns {{current_days: number, longest_days: number}}
 */
function computeStreak(dates, today, endDate) {
  const days = [...new Set(dates.map(dayNumber))].sort((a, b) => a - b);

  // S-3: ช่วงวันติดกันที่ยาวที่สุด
  let longest = 0;
  let run = 0;
  let previous = null;
  for (const day of days) {
    run = previous !== null && day === previous + 1 ? run + 1 : 1;
    if (run > longest) longest = run;
    previous = day;
  }

  // S-5: goal ที่จบแล้วไม่มี streak ปัจจุบัน (ตัดสินจาก end_date เท่านั้น ไม่ดู goals.status)
  let current = 0;
  if (endDate >= today) {
    const have = new Set(days);
    const todayNumber = dayNumber(today);
    // S-4: ไม่มี entry วันนี้ แต่มีเมื่อวาน → นับย้อนจากเมื่อวาน
    let cursor = null;
    if (have.has(todayNumber)) cursor = todayNumber;
    else if (have.has(todayNumber - 1)) cursor = todayNumber - 1;
    while (cursor !== null && have.has(cursor)) {
      current += 1;
      cursor -= 1;
    }
  }

  return { current_days: current, longest_days: longest };
}

module.exports = { computeStreak };
