#!/usr/bin/env node
/**
 * Safe read-only load test for Aziz&co.
 * Tests ONLY public read-only routes (/, /retail, /api/catalog) — NEVER triggers orders, payments, or alerts.
 *
 * Usage:
 *   node scripts/load-test.mjs
 *   TARGET_URL=https://www.azizco.store CONCURRENCY=20 DURATION_SEC=15 node scripts/load-test.mjs
 */

const baseUrl = (process.env.TARGET_URL || 'https://www.azizco.store').replace(/\/+$/, '');
const concurrency = Math.max(1, Math.min(100, Number(process.env.CONCURRENCY) || 15));
const durationSec = Math.max(3, Math.min(120, Number(process.env.DURATION_SEC) || 15));
const paths = ['/', '/retail', '/api/catalog'];

const latencies = [];
let okCount = 0;
let rateLimitedCount = 0;
let errorCount = 0;
let cacheHits = 0;
const statusCounts = new Map();

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return Math.round(sorted[idx]);
}

async function hit(url) {
  const start = performance.now();
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { 'User-Agent': 'azizco-safe-load-test/1.0' },
      signal: AbortSignal.timeout(10_000),
    });
    const elapsed = performance.now() - start;
    latencies.push(elapsed);
    statusCounts.set(res.status, (statusCounts.get(res.status) || 0) + 1);
    if (res.headers.get('x-vercel-cache') === 'HIT' || res.headers.get('x-aziz-cache') === 'HIT') {
      cacheHits += 1;
    }
    if (res.status === 429) rateLimitedCount += 1;
    else if (res.ok) okCount += 1;
    else errorCount += 1;
    await res.arrayBuffer();
  } catch {
    const elapsed = performance.now() - start;
    latencies.push(elapsed);
    errorCount += 1;
  }
}

async function main() {
  console.log(`Starting safe read-only load test against ${baseUrl}`);
  console.log(`Concurrency: ${concurrency} | Duration: ${durationSec}s | Routes: ${paths.join(', ')}\n`);

  const endAt = Date.now() + durationSec * 1000;
  let seq = 0;

  const workers = Array.from({ length: concurrency }, async () => {
    while (Date.now() < endAt) {
      const path = paths[seq % paths.length];
      seq += 1;
      await hit(`${baseUrl}${path}`);
    }
  });

  const startedAt = performance.now();
  await Promise.all(workers);
  const totalSec = (performance.now() - startedAt) / 1000;

  latencies.sort((a, b) => a - b);
  const total = okCount + rateLimitedCount + errorCount;
  const rps = totalSec > 0 ? (total / totalSec).toFixed(1) : '0.0';

  console.log('--- Results ---');
  console.log(`Total requests : ${total} (${rps} req/s)`);
  console.log(`2xx OK         : ${okCount}`);
  console.log(`429 Rate limit : ${rateLimitedCount}`);
  console.log(`Errors         : ${errorCount}`);
  console.log(`Cache HITs     : ${cacheHits}`);
  console.log(
    `Latency (ms)   : p50=${percentile(latencies, 50)} | p95=${percentile(latencies, 95)} | p99=${percentile(latencies, 99)}`
  );
  if (statusCounts.size > 0) {
    const summary = Array.from(statusCounts.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([code, count]) => `${code}:${count}`)
      .join(', ');
    console.log(`Status codes   : ${summary}`);
  }
}

main().catch((err) => {
  console.error('Load test failed:', err);
  process.exit(1);
});
