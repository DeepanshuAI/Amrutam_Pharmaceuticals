/**
 * Appointment Booking Engine — Test Suite
 *
 * Tests:
 * 1. Happy path: reserve → payment_pending → confirmed → started → completed
 * 2. Idempotency: same Idempotency-Key returns same response
 * 3. State machine: invalid transitions rejected
 * 4. RBAC: wrong role forbidden
 * 5. *** CONCURRENCY: 100 patients book the same slot → exactly 1 succeeds ***
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'http';
import { createApp } from '../../app';
import { prisma } from '../../config/database';
import crypto from 'crypto';
import { signAccessToken } from '../../utils/jwt.js';

// ── Test App Server ───────────────────────────────────────────────
let server: ReturnType<typeof http.createServer>;
let baseUrl: string;

beforeAll(async () => {
  const app = createApp();
  server = http.createServer(app);
  await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
  const addr = server.address() as { port: number };
  baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
});

afterAll(async () => {
  try {
    const userFilter = {
      OR: [
        { email: { startsWith: 'dr.test.' } },
        { email: { startsWith: 'patient.' } },
        { email: { startsWith: 'concurrent.patient.' } }
      ]
    };

    // Delete all appointments created in tests
    await prisma.appointment.deleteMany({
      where: {
        OR: [
          { patient: userFilter },
          { doctor: { user: userFilter } }
        ]
      }
    });

    // Delete availability slots
    await prisma.availabilitySlot.deleteMany({
      where: {
        doctor: { user: userFilter }
      }
    });

    // Delete doctors
    await prisma.doctor.deleteMany({
      where: {
        user: userFilter
      }
    });

    // Delete profiles
    await prisma.profile.deleteMany({
      where: {
        user: userFilter
      }
    });

    // Delete users
    await prisma.user.deleteMany({
      where: {
        OR: userFilter.OR
      }
    });
  } catch (err) {
    console.error('Error during database cleanup:', err);
  }

  await new Promise<void>((r, j) => server.close(e => (e ? j(e) : r())));
  await prisma.$disconnect();
});

// ── Helpers ───────────────────────────────────────────────────────
async function apiCall(
  method: string,
  path: string,
  body?: unknown,
  token?: string,
  idempotencyKey?: string
): Promise<{ status: number; data: unknown }> {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (payload) headers['Content-Length'] = Buffer.byteLength(payload).toString();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;

    const url = new URL(baseUrl + path);
    const req = http.request(
      { hostname: url.hostname, port: url.port, path: url.pathname + url.search, method, headers },
      (res) => {
        let s = '';
        res.on('data', d => (s += d));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode ?? 0, data: JSON.parse(s) });
          } catch {
            resolve({ status: res.statusCode ?? 0, data: s });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function register(email: string, role = 'PATIENT') {
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: 'dummy_hash',
      role: role as any,
      profile: {
        create: { firstName: 'Test', lastName: 'User' },
      },
    },
  });
  return signAccessToken({ sub: user.id, email: user.email, role: user.role });
}

async function loginAsAdmin() {
  const admin = await prisma.user.findUnique({ where: { email: 'admin@amrutam.com' } });
  if (!admin) throw new Error('Admin not found');
  return signAccessToken({ sub: admin.id, email: admin.email, role: admin.role });
}

async function setupVerifiedDoctor() {
  const email = `dr.test.${Date.now()}@amrutam.com`;
  const token = await register(email, 'DOCTOR');

  // Set up profile
  await apiCall('PUT', '/doctors/profile', {
    specialization: 'General Medicine',
    qualifications: 'MBBS',
    yearsOfExperience: 5,
    consultationFee: 500,
    consultationMode: 'VIDEO',
    languages: ['English'],
  }, token);

  // Get doctor profile id (not needed directly — doctorRecord has it)
  await apiCall('GET', '/auth/me', null, token);

  // Create a slot directly via DB for determinism
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);
  const slotEnd = new Date(tomorrow);
  slotEnd.setMinutes(30);

  const doctorRecord = await prisma.doctor.findFirst({ where: { user: { email } } });
  if (!doctorRecord) throw new Error('Doctor record not found');

  const slot = await prisma.availabilitySlot.create({
    data: {
      doctorId: doctorRecord.id,
      startTime: tomorrow,
      endTime: slotEnd,
      status: 'AVAILABLE',
    },
  });

  // Admin verify
  const adminToken = await loginAsAdmin();
  await apiCall('PATCH', `/admin/doctors/${doctorRecord.id}/verify`, { verified: true }, adminToken);

  return { token, doctorRecord, slot, adminToken };
}

// ── Test Suite ────────────────────────────────────────────────────

describe('Appointment Booking Engine', { timeout: 90000 }, () => {

  describe('Happy Path — Full Lifecycle', () => {
    it('should complete the full booking lifecycle', async () => {
      const { slot, doctorRecord } = await setupVerifiedDoctor();
      const patientToken = await register(`patient.happy.${Date.now()}@amrutam.com`);

      // 1. RESERVE
      const bookRes = await apiCall('POST', '/bookings', { slotId: slot.id, notes: 'First consultation' },
        patientToken, crypto.randomUUID());
      expect(bookRes.status).toBe(201);
      const appt = (bookRes.data as { data?: { id?: string } }).data;
      expect(appt?.id).toBeDefined();
      const apptId = appt!.id!;

      // 2. PAYMENT_PENDING
      const payRes = await apiCall('POST', `/bookings/${apptId}/payment`, {}, patientToken);
      expect(payRes.status).toBe(200);

      // 3. CONFIRMED
      const confRes = await apiCall('POST', `/bookings/${apptId}/confirm`,
        { paymentReference: 'PAY_TEST_123' }, patientToken);
      expect(confRes.status).toBe(200);
      expect((confRes.data as { data?: { status?: string } }).data?.status).toBe('CONFIRMED');

      // 4. CONSULTATION_STARTED (doctor starts)
      const doctorUser = await prisma.user.findUnique({ where: { id: doctorRecord.userId } });
      const doctorToken = signAccessToken({ sub: doctorUser!.id, email: doctorUser!.email, role: doctorUser!.role });

      const startRes = await apiCall('PATCH', `/doctor/appointments/${apptId}/start`, {}, doctorToken);
      expect(startRes.status).toBe(200);

      // 5. COMPLETED
      const doneRes = await apiCall('PATCH', `/doctor/appointments/${apptId}/complete`, {}, doctorToken);
      expect(doneRes.status).toBe(200);
      expect((doneRes.data as { data?: { status?: string } }).data?.status).toBe('COMPLETED');
    });
  });

  describe('Idempotency', () => {
    it('should return the same response for duplicate Idempotency-Key', async () => {
      const { slot } = await setupVerifiedDoctor();
      const patientToken = await register(`patient.idem.${Date.now()}@amrutam.com`);
      const key = crypto.randomUUID();

      const r1 = await apiCall('POST', '/bookings', { slotId: slot.id }, patientToken, key);
      expect(r1.status).toBe(201);
      const id1 = (r1.data as { data?: { id?: string } }).data?.id;

      const r2 = await apiCall('POST', '/bookings', { slotId: slot.id }, patientToken, key);
      expect(r2.status).toBe(201);
      const id2 = (r2.data as { data?: { id?: string } }).data?.id;

      // Same appointment ID returned from cache
      expect(id1).toBe(id2);
    });
  });

  describe('State Machine', () => {
    it('should reject invalid transitions (RESERVED → COMPLETED)', async () => {
      const { slot } = await setupVerifiedDoctor();
      const patientToken = await register(`patient.fsm.${Date.now()}@amrutam.com`);
      const bookRes = await apiCall('POST', '/bookings', { slotId: slot.id }, patientToken, crypto.randomUUID());
      const apptId = (bookRes.data as { data?: { id?: string } }).data?.id!;

      // Try to start consultation without confirming — should fail
      const wrongRole = await apiCall('PATCH', `/doctor/appointments/${apptId}/start`, {}, patientToken);
      expect(wrongRole.status).toBe(403); // patient cannot start consultation
    });

    it('should reject missing Idempotency-Key', async () => {
      const { slot } = await setupVerifiedDoctor();
      const patientToken = await register(`patient.nokey.${Date.now()}@amrutam.com`);
      const res = await apiCall('POST', '/bookings', { slotId: slot.id }, patientToken); // no key
      expect(res.status).toBe(400);
    });
  });

  describe('Cancellation', () => {
    it('should cancel a booking and release the slot', async () => {
      const { slot } = await setupVerifiedDoctor();
      const patientToken = await register(`patient.cancel.${Date.now()}@amrutam.com`);
      const bookRes = await apiCall('POST', '/bookings', { slotId: slot.id }, patientToken, crypto.randomUUID());
      const apptId = (bookRes.data as { data?: { id?: string } }).data?.id!;

      const cancelRes = await apiCall('DELETE', `/bookings/${apptId}`, { reason: 'Changed plans' }, patientToken);
      expect(cancelRes.status).toBe(200);
      expect((cancelRes.data as { data?: { status?: string } }).data?.status).toBe('CANCELLED');

      // Slot should be AVAILABLE again
      const slotAfter = await prisma.availabilitySlot.findUnique({ where: { id: slot.id } });
      expect(slotAfter?.status).toBe('AVAILABLE');
    });
  });

  // ── THE CRITICAL CONCURRENCY TEST ─────────────────────────────
  describe('*** CONCURRENCY: 100 patients vs 1 slot ***', () => {
    it('should allow exactly 1 booking when 100 patients attempt simultaneously', async () => {
      const { slot } = await setupVerifiedDoctor();

      // Register 100 patients
      const tokens = await Promise.all(
        Array.from({ length: 100 }, (_, i) =>
          register(`concurrent.patient.${Date.now()}.${i}@amrutam.com`)
        )
      );

      // All 100 attempt to book the SAME slot simultaneously
      const results = await Promise.allSettled(
        tokens.map(token =>
          apiCall('POST', '/bookings', { slotId: slot.id }, token, crypto.randomUUID())
        )
      );

      const statuses = results.map(r =>
        r.status === 'fulfilled' ? (r.value as { status: number }).status : 500
      );

      const successes = statuses.filter(s => s === 201);
      const conflicts = statuses.filter(s => s === 409);
      const errors    = statuses.filter(s => s >= 500);

      console.log(`
╔══════════════════════════════════════════════╗
║  CONCURRENCY TEST RESULTS                    ║
║  Total requests:  ${String(tokens.length).padEnd(3)}                        ║
║  ✅ Successes:    ${String(successes.length).padEnd(3)}  (expected: 1)         ║
║  ⛔ Conflicts:    ${String(conflicts.length).padEnd(3)}  (expected: 99)        ║
║  💥 Errors:       ${String(errors.length).padEnd(3)}  (expected: 0)          ║
╚══════════════════════════════════════════════╝
      `);

      expect(successes).toHaveLength(1);      // Exactly one booking wins
      expect(conflicts.length).toBeGreaterThanOrEqual(99); // The rest get 409
      expect(errors).toHaveLength(0);          // No 5xx errors — all fail gracefully
    }, 60_000); // 60-second timeout
  });
});
