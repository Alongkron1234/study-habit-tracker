/**
 * summary.js — F-14 สรุปและการกรองของ goal (FR-15)
 * Contract: docs/sprints/sprint-3/F-14-summary-filter.md (v1.1) S-2 ถึง S-10, S-13
 *
 * ฟังก์ชันบริสุทธิ์ รับและคืนวันที่เป็นสตริง YYYY-MM-DD ไม่ใช้ Date ที่ผูกเขตเวลาเครื่อง
 * (สตริงรูปแบบนี้เทียบลำดับด้วย < > ได้ตรงกับลำดับของวัน)
 */
const { isValidDate, daysInclusive } = require('./dates');

const MAX_RANGE_DAYS = 366; // S-9
const DAY_MS = 24 * 60 * 60 * 1000;

function addDays(ymd, n) {
  return new Date(Date.parse(`${ymd}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** วันจันทร์ของสัปดาห์ที่มีวันนั้น (สัปดาห์ ISO จันทร์ถึงอาทิตย์, S-2) */
function mondayOf(ymd) {
  const weekday = new Date(`${ymd}T00:00:00Z`).getUTCDay(); // 0 = อาทิตย์
  return addDays(ymd, -((weekday + 6) % 7));
}

/**
 * หา from/to ที่ใช้จริงจาก query (S-6 ถึง S-10)
 * @param {{from?: unknown, to?: unknown}} query ค่าจาก req.query (อาจเป็น array ถ้าส่งซ้ำ)
 * @param {{start_date: string, end_date: string}} goal
 * @param {string} today YYYY-MM-DD ตามเวลาไทย
 * @returns {{ok: true, from: string, to: string} | {ok: false, fields: Record<string, string>}}
 */
function resolveRange(query, goal, today) {
  const fields = {};
  for (const key of ['from', 'to']) {
    if (query[key] !== undefined && !isValidDate(query[key])) fields[key] = 'invalid date';
  }
  if (Object.keys(fields).length > 0) return { ok: false, fields };

  // S-6: ค่าเริ่มต้น from = start_date, to = min(end_date, วันนี้) และไม่ก่อน from
  let defaultTo = goal.end_date < today ? goal.end_date : today;
  if (defaultTo < goal.start_date) defaultTo = goal.start_date;

  const from = query.from ?? goal.start_date;
  const to = query.to ?? defaultTo;

  if (from > to) return { ok: false, fields: { to: 'before from' } };
  if (daysInclusive(from, to) > MAX_RANGE_DAYS) return { ok: false, fields: { to: 'range too long' } };
  return { ok: true, from, to };
}

/**
 * สรุป entry ในช่วง [from, to] รวมปลายทั้งสอง (S-2 ถึง S-4)
 * @param {{entry_date: string, minutes: number}[]} entries
 * @param {string} from
 * @param {string} to
 */
function summarize(entries, from, to) {
  // S-3: ทุกสัปดาห์ที่คาบเกี่ยวกับช่วง เรียงเก่าไปใหม่ เริ่มที่ 0
  const weeks = [];
  const byWeek = new Map();
  for (let ws = mondayOf(from); ws <= to; ws = addDays(ws, 7)) {
    const w = { week_start: ws, days_recorded: 0, total_minutes: 0 };
    weeks.push(w);
    byWeek.set(ws, w);
  }

  let days_recorded = 0;
  let total_minutes = 0;
  for (const { entry_date, minutes } of entries) {
    if (entry_date < from || entry_date > to) continue;
    const w = byWeek.get(mondayOf(entry_date));
    w.days_recorded += 1; // S-4: 1 entry ต่อวัน (BR-01)
    w.total_minutes += minutes;
    days_recorded += 1;
    total_minutes += minutes;
  }

  return { days_recorded, total_minutes, weeks };
}

module.exports = { resolveRange, summarize };
