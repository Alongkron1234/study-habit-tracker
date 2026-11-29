/**
 * streak.test.js — F-13 unit ของ computeStreak(dates, today, endDate)
 * Contract: docs/sprints/sprint-3/F-13-streak.md (v1.1) §4
 *   TEST-F13-01a ถึง 01j
 * Requirements: FR-14, BR-05
 *
 * ฟังก์ชันบริสุทธิ์ ไม่แตะฐานข้อมูล; กำหนด today เองจึงทดสอบข้ามเดือน/ปี/29 ก.พ. ได้ (S-7)
 * require อยู่ในแต่ละเทสต์ เพื่อให้ตอน RED ทุกข้อรายงานแยกกัน ไม่ล้มทั้งไฟล์
 */
const { addDays } = require('./helpers/fixtures');

const compute = (...args) => require('../src/lib/streak').computeStreak(...args);
const T = '2026-12-10';
const d = (n) => addDays(T, n);
const result = (current_days, longest_days) => ({ current_days, longest_days });

describe('computeStreak (S-2 ถึง S-7)', () => {
  test('TEST-F13-01a: ไม่มี entry → 0 และ 0', () => {
    expect(compute([], T, T)).toEqual(result(0, 0));
  });

  test('TEST-F13-01b: มี entry วันนี้อย่างเดียว → 1 และ 1', () => {
    expect(compute([T], T, T)).toEqual(result(1, 1));
  });

  test('TEST-F13-01c: ไม่มีวันนี้แต่มีเมื่อวาน → 1 และ 1 (S-4)', () => {
    expect(compute([d(-1)], T, T)).toEqual(result(1, 1));
  });

  test('TEST-F13-01d: มีแค่เมื่อวานซืน → current 0, longest 1', () => {
    expect(compute([d(-2)], T, T)).toEqual(result(0, 1));
  });

  test('TEST-F13-01e: ช่วงเก่า 3 วัน + ช่วงล่าสุด 2 วัน → current 2, longest 3', () => {
    expect(compute([d(-6), d(-5), d(-4), d(-1), T], T, T)).toEqual(result(2, 3));
  });

  test('TEST-F13-01f: ส่งวันที่ลำดับกลับด้านได้ผลเท่ากัน (S-7)', () => {
    expect(compute([d(-1), d(-2), d(-3)], T, T)).toEqual(result(3, 3));
    expect(compute([d(-3), d(-2), d(-1)], T, T)).toEqual(result(3, 3));
  });

  test('TEST-F13-01g: ข้ามปี 2026-12-30 ถึง 2027-01-02 → 4 และ 4', () => {
    const dates = ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'];
    expect(compute(dates, '2027-01-02', '2027-01-02')).toEqual(result(4, 4));
  });

  test('TEST-F13-01h: ปีอธิกสุรทิน 2028 นับ 29 ก.พ. ส่วน 2027 ไม่มี 29 ก.พ.', () => {
    expect(compute(['2028-02-28', '2028-02-29', '2028-03-01'], '2028-03-01', '2028-03-01')).toEqual(result(3, 3));
    expect(compute(['2027-02-28', '2027-03-01'], '2027-03-01', '2027-03-01')).toEqual(result(2, 2));
  });

  test('TEST-F13-01i: goal จบแล้ว (endDate = วันนี้ − 1) → current 0, longest ตามปกติ (S-5)', () => {
    expect(compute([d(-3), d(-2), d(-1)], T, d(-1))).toEqual(result(0, 3));
  });

  test('TEST-F13-01j: endDate = วันนี้ ยัง active → current นับตามปกติ', () => {
    expect(compute([d(-1), T], T, T)).toEqual(result(2, 2));
  });
});
