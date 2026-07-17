/**
 * Amrutam — k6 Booking Load Test
 * 
 * Tests the slot-booking endpoint under concurrent load.
 * Simulates 100 VUs all trying to book the SAME slot.
 *
 * Run:
 *   k6 run backend/k6/booking-load-test.js \
 *     -e BASE_URL=http://localhost:4000/api/v1 \
 *     -e SLOT_ID=<uuid> \
 *     -e TOKEN=<patient-jwt>
 *
 * Expected output:
 *   - Exactly 1 request gets HTTP 201
 *   - All others get HTTP 409
 *   - Zero HTTP 5xx responses
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate } from 'k6/metrics';
import { randomUUID } from 'k6/crypto';

// ── Custom Metrics ────────────────────────────────────────────────
const successfulBookings = new Counter('successful_bookings');
const conflictResponses  = new Counter('conflict_responses');
const serverErrors       = new Counter('server_errors');
const errorRate          = new Rate('error_rate');

// ── Load Stages ───────────────────────────────────────────────────
export const options = {
  scenarios: {
    // Ramp up to 100 VUs in 5s, hold for 20s, ramp down in 5s
    concurrent_bookings: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '5s',  target: 100 },
        { duration: '20s', target: 100 },
        { duration: '5s',  target: 0   },
      ],
    },
  },
  thresholds: {
    // All requests must succeed at the HTTP level (2xx or expected 4xx)
    http_req_failed:         ['rate<0.01'],   // < 1% transport errors
    'error_rate':            ['rate<0.01'],   // < 1% 5xx
    'successful_bookings':   ['count==1'],    // Exactly ONE booking should succeed
  },
};

// ── Test Scenario ─────────────────────────────────────────────────
export default function () {
  const baseUrl = __ENV.BASE_URL || 'http://localhost:4000/api/v1';
  const slotId  = __ENV.SLOT_ID;
  const token   = __ENV.TOKEN;

  if (!slotId || !token) {
    console.error('SLOT_ID and TOKEN environment variables are required');
    return;
  }

  const res = http.post(
    `${baseUrl}/bookings`,
    JSON.stringify({ slotId }),
    {
      headers: {
        'Content-Type':    'application/json',
        'Authorization':   `Bearer ${token}`,
        'Idempotency-Key': randomUUID(),
      },
      timeout: '10s',
    }
  );

  const ok = check(res, {
    'HTTP 201 (success) or 409 (conflict) — no 5xx': r =>
      r.status === 201 || r.status === 409,
  });

  if (res.status === 201) successfulBookings.add(1);
  else if (res.status === 409) conflictResponses.add(1);
  else {
    serverErrors.add(1);
    errorRate.add(1);
    console.error(`Unexpected status ${res.status}: ${res.body}`);
  }

  if (!ok) errorRate.add(1);

  sleep(0.1);
}

// ── Summary formatter ─────────────────────────────────────────────
export function handleSummary(data) {
  const bookings  = data.metrics['successful_bookings']?.values?.count ?? 0;
  const conflicts = data.metrics['conflict_responses']?.values?.count  ?? 0;
  const errors    = data.metrics['server_errors']?.values?.count       ?? 0;

  const report = `
╔══════════════════════════════════════════════════════╗
║  AMRUTAM — Booking Load Test Summary                 ║
╠══════════════════════════════════════════════════════╣
║  Successful bookings (201):  ${String(bookings).padEnd(23)} ║
║  Conflict responses  (409):  ${String(conflicts).padEnd(23)} ║
║  Server errors       (5xx):  ${String(errors).padEnd(23)} ║
╠══════════════════════════════════════════════════════╣
║  Concurrency guarantee: ${bookings === 1 ? '✅ PASSED' : '❌ FAILED'} (exactly 1 booking) ║
╚══════════════════════════════════════════════════════╝
`;

  console.log(report);
  return { stdout: report };
}
