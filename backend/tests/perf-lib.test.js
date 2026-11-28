/**
 * perf-lib.test.js — F-12 unit tests ของฟังก์ชันบริสุทธิ์ในสคริปต์วัดประสิทธิภาพ
 *
 * Contract: docs/sprints/sprint-2/F-12-performance-baseline.md v1.1 §4
 *   - TEST-F12-01a–d: percentile แบบ nearest-rank (AC-F12-03)
 *   - TEST-F12-02a–c: summarize และ measure (AC-F12-02)
 *   - TEST-F12-03a–c: evaluate เทียบ p95 ดิบกับเกณฑ์ (AC-F12-04)
 *   - TEST-F12-04: resolveDatabaseUrl ไม่ fallback ไป DATABASE_URL (AC-F12-05)
 *
 * ไม่ใช้ฐานข้อมูล
 */
const { percentile, summarize, evaluate, measure, resolveDatabaseUrl } = require('../scripts/perf-lib');

const range = (n) => Array.from({ length: n }, (_, i) => i + 1);

describe('percentile (nearest-rank, S-6)', () => {
  test('TEST-F12-01a: p95 ของ 1..100 = 95, p95 ของ 1..200 = 190, p50 ของ [1,2,3,4] = 2', () => {
    expect(percentile(range(100), 95)).toBe(95);
    expect(percentile(range(200), 95)).toBe(190);
    expect(percentile([1, 2, 3, 4], 50)).toBe(2);
  });

  test('TEST-F12-01b: ค่าขอบ N=1, p=100 (ค่าสูงสุด), p=0 (ค่าต่ำสุด)', () => {
    expect(percentile([7], 95)).toBe(7);
    expect(percentile([3, 1, 2], 100)).toBe(3);
    expect(percentile([3, 1, 2], 0)).toBe(1);
  });

  test('TEST-F12-01c: อินพุตไม่เรียงให้ผลถูก และไม่แก้ array เดิม', () => {
    const input = [5, 1, 4, 2, 3];
    expect(percentile(input, 95)).toBe(5);
    expect(input).toEqual([5, 1, 4, 2, 3]);
  });

  test('TEST-F12-01d: array ว่าง หรือ p นอก 0–100 / NaN → RangeError', () => {
    expect(() => percentile([], 95)).toThrow(RangeError);
    expect(() => percentile([1], -1)).toThrow(RangeError);
    expect(() => percentile([1], 101)).toThrow(RangeError);
    expect(() => percentile([1], NaN)).toThrow(RangeError);
  });
});

describe('summarize และ measure', () => {
  test('TEST-F12-02a: summarize คืน count, p50, p95, max', () => {
    expect(summarize([10, 20, 30, 40])).toEqual({ count: 4, p50: 20, p95: 40, max: 40 });
    expect(summarize(range(200))).toEqual({ count: 200, p50: 100, p95: 190, max: 200 });
  });

  test('TEST-F12-02b: measure เรียก fn warmup + requests ครั้ง และคืนเวลาเฉพาะ requests ครั้งหลัง', async () => {
    let calls = 0;
    const times = await measure(async () => { calls += 1; }, { requests: 5, warmup: 3 });
    expect(calls).toBe(8);
    expect(times).toHaveLength(5);
    times.forEach((t) => {
      expect(typeof t).toBe('number');
      expect(t).toBeGreaterThanOrEqual(0);
    });
  });

  test('TEST-F12-02c: fn โยนข้อผิดพลาดครั้งที่ 4 → measure ปฏิเสธด้วยข้อผิดพลาดนั้น', async () => {
    let calls = 0;
    const boom = new Error('unexpected status 500');
    const fn = async () => {
      calls += 1;
      if (calls === 4) throw boom;
    };
    await expect(measure(fn, { requests: 5, warmup: 3 })).rejects.toBe(boom);
    expect(calls).toBe(4);
  });
});

describe('evaluate (S-7: p95 < เกณฑ์ ถือว่าผ่าน, เทียบค่าดิบ)', () => {
  test('TEST-F12-03a: ทุก endpoint ต่ำกว่าเกณฑ์ → pass', () => {
    expect(evaluate([{ id: 'E1', p95: 499.9 }, { id: 'E2', p95: 10 }], 500))
      .toEqual({ pass: true, failures: [] });
  });

  test('TEST-F12-03c: 499.96 ผ่าน (ไม่ปัดเป็น 500.0 ก่อนเทียบ)', () => {
    expect(evaluate([{ id: 'E1', p95: 499.96 }], 500)).toEqual({ pass: true, failures: [] });
  });

  test('TEST-F12-03b: เท่ากับเกณฑ์พอดีไม่ผ่าน และ failures มีเฉพาะ endpoint นั้น', () => {
    expect(evaluate([{ id: 'E1', p95: 500 }, { id: 'E2', p95: 10 }], 500))
      .toEqual({ pass: false, failures: ['E1'] });
  });
});

describe('resolveDatabaseUrl (S-10)', () => {
  test('TEST-F12-04: ใช้ PERF_ ก่อน แล้ว TEST_; มีแค่ DATABASE_URL → ปฏิเสธ', () => {
    expect(() => resolveDatabaseUrl({ DATABASE_URL: 'x' })).toThrow(/DATABASE_URL/);
    expect(resolveDatabaseUrl({ TEST_DATABASE_URL: 'a' })).toBe('a');
    expect(resolveDatabaseUrl({ PERF_DATABASE_URL: 'p', TEST_DATABASE_URL: 'a' })).toBe('p');
  });
});
