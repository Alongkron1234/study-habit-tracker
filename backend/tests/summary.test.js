/**
 * summary.test.js — F-14 unit ของ summarize(entries, from, to) และ resolveRange(query, goal, today)
 * Contract: docs/sprints/sprint-3/F-14-summary-filter.md (v1.1) §4
 *   TEST-F14-01a ถึง 01e, TEST-F14-02a ถึง 02h
 * Requirements: FR-15, BR-01, NFR-06
 *
 * ฟังก์ชันบริสุทธิ์ ไม่แตะฐานข้อมูล วันที่เป็นสตริง YYYY-MM-DD ทั้งหมด (S-13)
 * require อยู่ในแต่ละเทสต์ เพื่อให้ตอน RED ทุกข้อรายงานแยกกัน ไม่ล้มทั้งไฟล์
 */
const summarize = (...args) => require('../src/lib/summary').summarize(...args);
const resolveRange = (...args) => require('../src/lib/summary').resolveRange(...args);

const week = (week_start, days_recorded, total_minutes) => ({ week_start, days_recorded, total_minutes });
const e = (entry_date, minutes) => ({ entry_date, minutes });

// ═══════════════════════════════════════════════════════════════
describe('summarize (S-2 ถึง S-4)', () => {
  const entries01a = [
    e('2026-11-24', 5), // ก่อน from
    e('2026-11-25', 30),
    e('2026-11-29', 40),
    e('2026-11-30', 20),
    e('2026-12-08', 10),
    e('2026-12-09', 7), // หลัง to
  ];
  const expected01a = {
    days_recorded: 4,
    total_minutes: 100,
    weeks: [week('2026-11-23', 2, 70), week('2026-11-30', 1, 20), week('2026-12-07', 1, 10)],
  };

  test('TEST-F14-01a: นับเฉพาะ entry ในช่วง และแบ่งสัปดาห์จันทร์ถึงอาทิตย์ (สัปดาห์แรก/สุดท้ายถูกช่วงตัด)', () => {
    expect(summarize(entries01a, '2026-11-25', '2026-12-08')).toEqual(expected01a);
  });

  test('TEST-F14-01b: ไม่มี entry → 0, 0 และทุกสัปดาห์ในช่วงเป็น 0', () => {
    expect(summarize([], '2026-11-23', '2026-12-06')).toEqual({
      days_recorded: 0,
      total_minutes: 0,
      weeks: [week('2026-11-23', 0, 0), week('2026-11-30', 0, 0)],
    });
  });

  test('TEST-F14-01c: สัปดาห์เดียวที่ข้ามปี (2026-12-28 ถึง 2027-01-03)', () => {
    expect(summarize([e('2026-12-31', 30), e('2027-01-01', 40)], '2026-12-28', '2027-01-03')).toEqual({
      days_recorded: 2,
      total_minutes: 70,
      weeks: [week('2026-12-28', 2, 70)],
    });
  });

  test('TEST-F14-01d: from = to เป็นวันอาทิตย์ → week_start เป็นวันจันทร์ก่อนหน้า', () => {
    expect(summarize([e('2026-11-29', 25)], '2026-11-29', '2026-11-29')).toEqual({
      days_recorded: 1,
      total_minutes: 25,
      weeks: [week('2026-11-23', 1, 25)],
    });
  });

  test('TEST-F14-01e: ลำดับของ entry ไม่มีผลต่อผล', () => {
    const shuffled = [entries01a[4], entries01a[0], entries01a[3], entries01a[5], entries01a[1], entries01a[2]];
    expect(summarize(shuffled, '2026-11-25', '2026-12-08')).toEqual(expected01a);
  });
});

// ═══════════════════════════════════════════════════════════════
describe('resolveRange (S-6 ถึง S-10)', () => {
  const goal = { start_date: '2026-11-01', end_date: '2026-12-31' };
  const today = '2026-11-29';

  test('TEST-F14-02a: ไม่ส่ง query → from = start_date, to = วันนี้', () => {
    expect(resolveRange({}, goal, today)).toEqual({ ok: true, from: '2026-11-01', to: '2026-11-29' });
  });

  test('TEST-F14-02b: goal จบแล้ว → to = end_date', () => {
    const ended = { start_date: '2026-11-01', end_date: '2026-11-20' };
    expect(resolveRange({}, ended, today)).toEqual({ ok: true, from: '2026-11-01', to: '2026-11-20' });
  });

  test('TEST-F14-02c: goal ยังไม่เริ่ม → from = to = start_date', () => {
    const future = { start_date: '2026-12-01', end_date: '2026-12-31' };
    expect(resolveRange({}, future, today)).toEqual({ ok: true, from: '2026-12-01', to: '2026-12-01' });
  });

  test('TEST-F14-02d: ส่งมาแค่ตัวเดียว อีกตัวใช้ค่าเริ่มต้น', () => {
    expect(resolveRange({ from: '2026-11-10' }, goal, today)).toEqual({ ok: true, from: '2026-11-10', to: '2026-11-29' });
    expect(resolveRange({ to: '2026-11-15' }, goal, today)).toEqual({ ok: true, from: '2026-11-01', to: '2026-11-15' });
  });

  test.each([['2026-02-30'], ['2026/11/01'], ['abc'], [['2026-11-01', '2026-11-02']]])(
    'TEST-F14-02e: from = %j → fields.from = "invalid date"',
    (from) => {
      expect(resolveRange({ from }, goal, today)).toEqual({ ok: false, fields: { from: 'invalid date' } });
    }
  );

  test('TEST-F14-02f: from > to → fields.to = "before from"', () => {
    expect(resolveRange({ from: '2026-11-20', to: '2026-11-19' }, goal, today)).toEqual({
      ok: false,
      fields: { to: 'before from' },
    });
  });

  test('TEST-F14-02g: ช่วง 366 วันพอดีผ่าน, 367 วัน → "range too long"', () => {
    expect(resolveRange({ from: '2026-01-01', to: '2027-01-01' }, goal, today)).toEqual({
      ok: true,
      from: '2026-01-01',
      to: '2027-01-01',
    });
    expect(resolveRange({ from: '2026-01-01', to: '2027-01-02' }, goal, today)).toEqual({
      ok: false,
      fields: { to: 'range too long' },
    });
  });

  test('TEST-F14-02h: ผิดทั้งสอง field → รายงานครบ และไม่ตรวจ "before from"', () => {
    expect(resolveRange({ from: 'x', to: 'y' }, goal, today)).toEqual({
      ok: false,
      fields: { from: 'invalid date', to: 'invalid date' },
    });
  });
});
