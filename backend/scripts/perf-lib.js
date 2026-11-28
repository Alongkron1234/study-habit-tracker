/**
 * perf-lib.js — ฟังก์ชันบริสุทธิ์ของสคริปต์วัดประสิทธิภาพ F-12 (แยกไว้เพื่อ unit test)
 *
 * Contract: docs/sprints/sprint-2/F-12-performance-baseline.md §2
 * Requirements: NFR-09
 */

/**
 * nearest-rank percentile (S-6): เรียงจากน้อยไปมาก แล้วเลือกลำดับ ceil(p/100 × N)
 * p = 0 ใช้ลำดับที่ 1 (ค่าต่ำสุด) ไม่แก้ array ต้นฉบับ
 * @param {number[]} values
 * @param {number} p 0–100
 * @returns {number}
 */
function percentile(values, p) {
  if (!Array.isArray(values) || values.length === 0) {
    throw new RangeError('percentile: values must be a non-empty array');
  }
  if (typeof p !== 'number' || !Number.isFinite(p) || p < 0 || p > 100) {
    throw new RangeError('percentile: p must be a number from 0 to 100');
  }
  const sorted = [...values].sort((a, b) => a - b);
  // คูณก่อนหาร (p × N / 100) เพื่อเลี่ยงทศนิยมลอยตัว เช่น 0.95 × 200 ไม่ได้ 190 พอดีในบางกรณี
  const rank = Math.max(1, Math.ceil((p * sorted.length) / 100));
  return sorted[rank - 1];
}

/**
 * @param {number[]} samples เวลา (ms)
 * @returns {{count: number, p50: number, p95: number, max: number}}
 */
function summarize(samples) {
  return {
    count: samples.length,
    p50: percentile(samples, 50),
    p95: percentile(samples, 95),
    max: percentile(samples, 100),
  };
}

/**
 * S-7: ผ่านเมื่อ p95 < เกณฑ์ (เท่ากับเกณฑ์ไม่ผ่าน) เทียบค่าดิบ ไม่ปัด
 * @param {{id: string, p95: number}[]} results
 * @param {number} thresholdMs
 * @returns {{pass: boolean, failures: string[]}}
 */
function evaluate(results, thresholdMs) {
  const failures = results.filter((r) => !(r.p95 < thresholdMs)).map((r) => r.id);
  return { pass: failures.length === 0, failures };
}

/**
 * S-5: เรียก fn ทีละครั้ง warmup + requests ครั้ง คืนเวลา (ms) ของ requests ครั้งหลัง
 * `before` (ถ้ามี) ถูกเรียกก่อน fn ทุกครั้งนอกช่วงจับเวลา (S-8: เตรียมสถานะให้ POST ซ้ำได้)
 * fn หรือ before โยนข้อผิดพลาด → ปฏิเสธทันที ไม่คืนผลบางส่วน (S-9)
 * @param {() => Promise<void>} fn
 * @param {{requests: number, warmup: number, before?: () => Promise<void>}} options
 * @returns {Promise<number[]>}
 */
async function measure(fn, { requests, warmup, before }) {
  const times = [];
  for (let i = 0; i < warmup + requests; i += 1) {
    if (before) await before();
    const start = process.hrtime.bigint();
    await fn();
    const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
    if (i >= warmup) times.push(elapsedMs);
  }
  return times;
}

/**
 * S-10: ใช้ PERF_DATABASE_URL ถ้ามี มิฉะนั้น TEST_DATABASE_URL; ห้าม fallback ไป DATABASE_URL
 * @param {Record<string, string | undefined>} env
 * @returns {string}
 */
function resolveDatabaseUrl(env) {
  const url = env.PERF_DATABASE_URL || env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error(
      'Refusing to run: set PERF_DATABASE_URL or TEST_DATABASE_URL to a test database. ' +
      'DATABASE_URL is never used by the performance script (it may point at dev or production data).'
    );
  }
  return url;
}

function readNumber(env, name, fallback, { min, integer }) {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min || (integer && !Number.isInteger(value))) {
    throw new Error(`Invalid ${name}="${raw}": expected ${integer ? 'an integer' : 'a number'} >= ${min}`);
  }
  return value;
}

/**
 * ค่าตั้งของการวัด (§2): PERF_REQUESTS (200), PERF_WARMUP (20), PERF_P95_MS (500)
 * @param {Record<string, string | undefined>} env
 */
function readConfig(env) {
  return {
    requests: readNumber(env, 'PERF_REQUESTS', 200, { min: 1, integer: true }),
    warmup: readNumber(env, 'PERF_WARMUP', 20, { min: 0, integer: true }),
    thresholdMs: readNumber(env, 'PERF_P95_MS', 500, { min: Number.MIN_VALUE, integer: false }),
  };
}

module.exports = { percentile, summarize, evaluate, measure, resolveDatabaseUrl, readConfig };
