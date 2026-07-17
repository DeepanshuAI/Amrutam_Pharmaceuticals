import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { prisma } from '../../config/database.js';
import { generateSecureToken } from '../../utils/crypto.js';
import { hashPassword } from '../../utils/hash.js';

const app = createApp();

describe('Doctor & Availability Integration Tests', () => {
  const randomSuffix = generateSecureToken(8);
  const docEmail = `doc.test.${randomSuffix}@amrutam.com`;
  const patEmail = `pat.test.${randomSuffix}@amrutam.com`;
  const adminEmail = `admin.test.${randomSuffix}@amrutam.com`;
  const password = 'TestPassword@1234';

  let docToken = '';
  let docProfileId = '';

  let patToken = '';
  
  let adminToken = '';

  beforeAll(async () => {
    // Create test Doctor
    const hashed = await hashPassword(password);
    const docUser = await prisma.user.create({
      data: {
        email: docEmail,
        passwordHash: hashed,
        role: 'DOCTOR',
        profile: {
          create: { firstName: 'Testing', lastName: 'Doctor' },
        },
      },
    });
    void docUser; // used for ref tracking only

    // Create test Patient
    await prisma.user.create({
      data: {
        email: patEmail,
        passwordHash: hashed,
        role: 'PATIENT',
        profile: {
          create: { firstName: 'Testing', lastName: 'Patient' },
        },
      },
    });

    // Create test Admin
    const adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: hashed,
        role: 'ADMIN',
        profile: {
          create: { firstName: 'Testing', lastName: 'Admin' },
        },
      },
    });
    void adminUser; // id not needed

    // Retrieve tokens via login
    const docLogin = await request(app).post('/api/v1/auth/login').send({ email: docEmail, password });
    docToken = docLogin.body.data.tokens.accessToken;

    const patLogin = await request(app).post('/api/v1/auth/login').send({ email: patEmail, password });
    patToken = patLogin.body.data.tokens.accessToken;

    const adminLogin = await request(app).post('/api/v1/auth/login').send({ email: adminEmail, password });
    adminToken = adminLogin.body.data.tokens.accessToken;
  });

  afterAll(async () => {
    // Delete created slots, profiles, and users
    await prisma.availabilitySlot.deleteMany({
      where: { doctor: { user: { email: { startsWith: 'doc.test.' } } } },
    });
    await prisma.doctor.deleteMany({
      where: { user: { email: { startsWith: 'doc.test.' } } },
    });
    await prisma.profile.deleteMany({
      where: {
        user: {
          OR: [
            { email: { startsWith: 'doc.test.' } },
            { email: { startsWith: 'pat.test.' } },
            { email: { startsWith: 'admin.test.' } },
          ],
        },
      },
    });
    await prisma.auditLog.deleteMany({
      where: {
        user: {
          OR: [
            { email: { startsWith: 'doc.test.' } },
            { email: { startsWith: 'pat.test.' } },
            { email: { startsWith: 'admin.test.' } },
          ],
        },
      },
    });
    await prisma.user.deleteMany({
      where: {
        OR: [
          { email: { startsWith: 'doc.test.' } },
          { email: { startsWith: 'pat.test.' } },
          { email: { startsWith: 'admin.test.' } },
        ],
      },
    });
  });

  // 1. UPDATE PROFILE
  it('should successfully update doctor profile', async () => {
    const res = await request(app)
      .put('/api/v1/doctors/profile')
      .set('Authorization', `Bearer ${docToken}`)
      .send({
        specialization: 'Cardiology',
        qualifications: 'MBBS, MD',
        yearsOfExperience: 10,
        consultationFee: 500,
        clinicName: 'Heart Clinic',
        biography: 'Experienced cardiologist.',
        languages: ['English', 'Hindi'],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.specialization).toBe('Cardiology');
    expect(res.body.data.consultationFee).toBe(500);

    docProfileId = res.body.data.id;
  });

  // 2. CREATE SLOTS
  it('should successfully create availability slots', async () => {
    const start = new Date();
    start.setDate(start.getDate() + 1); // tomorrow
    start.setHours(9, 0, 0, 0);

    const end = new Date(start);
    end.setHours(9, 30, 0, 0);

    const res = await request(app)
      .post('/api/v1/doctors/availability')
      .set('Authorization', `Bearer ${docToken}`)
      .send({
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('AVAILABLE');
  });

  // 3. OVERLAP REJECTION
  it('should reject overlapping availability slots', async () => {
    const start = new Date();
    start.setDate(start.getDate() + 1);
    start.setHours(9, 15, 0, 0); // overlaps with 9:00 - 9:30

    const end = new Date(start);
    end.setHours(9, 45, 0, 0);

    const res = await request(app)
      .post('/api/v1/doctors/availability')
      .set('Authorization', `Bearer ${docToken}`)
      .send({
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('overlaps');
  });

  // 4. INVALID SLOT TIMES
  it('should reject slots with end time before start time', async () => {
    const start = new Date();
    start.setDate(start.getDate() + 1);
    start.setHours(10, 0, 0, 0);

    const end = new Date(start);
    end.setHours(9, 0, 0, 0); // end before start

    const res = await request(app)
      .post('/api/v1/doctors/availability')
      .set('Authorization', `Bearer ${docToken}`)
      .send({
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  // 5. PUBLIC DIRECTORY SEARCH (Verification constraint check)
  it('should NOT return unverified doctor in search directory', async () => {
    const res = await request(app)
      .get('/api/v1/doctors')
      .query({ name: 'Testing' });

    expect(res.status).toBe(200);
    const matches = res.body.data.doctors.filter((d: any) => d.id === docProfileId);
    expect(matches.length).toBe(0); // must not show unverified doctor
  });

  // 6. ADMIN VERIFICATION
  it('should allow admin to verify a doctor profile', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/doctors/${docProfileId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ verified: true });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.verified).toBe(true);
  });

  it('should now return verified doctor in search directory', async () => {
    const res = await request(app)
      .get('/api/v1/doctors')
      .query({ name: 'Testing' });

    expect(res.status).toBe(200);
    const matches = res.body.data.doctors.filter((d: any) => d.id === docProfileId);
    expect(matches.length).toBe(1);
    expect(matches[0].specialization).toBe('Cardiology');
  });

  // 7. RBAC GUARD CHECK
  it('should prevent patients from creating availability slots', async () => {
    const res = await request(app)
      .post('/api/v1/doctors/availability')
      .set('Authorization', `Bearer ${patToken}`)
      .send({
        startTime: new Date().toISOString(),
        endTime: new Date().toISOString(),
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });
});
