import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { prisma } from '../../config/database.js';
import { generateSecureToken } from '../../utils/crypto.js';

const app = createApp();

describe('Auth Integration Tests', () => {
  const randomSuffix = generateSecureToken(8);
  const testEmail = `integration.test.${randomSuffix}@amrutam.com`;
  const testPassword = 'IntegrationTest@1234';
  const firstName = 'Integration';
  const lastName = 'TestUser';
  let accessToken = '';
  let refreshToken = '';

  afterAll(async () => {
    // Clean up all integration test records from User, Profile and AuditLog tables
    await prisma.profile.deleteMany({
      where: { user: { email: { startsWith: 'integration.test.' } } },
    });
    await prisma.auditLog.deleteMany({
      where: { user: { email: { startsWith: 'integration.test.' } } },
    });
    await prisma.user.deleteMany({
      where: { email: { startsWith: 'integration.test.' } },
    });
  });

  // 1. REGISTER
  it('should successfully register a new patient user', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: testEmail,
        password: testPassword,
        firstName,
        lastName,
        role: 'PATIENT',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(testEmail);
    expect(res.body.data.user.role).toBe('PATIENT');
    expect(res.body.data.user.profile.firstName).toBe(firstName);
    expect(res.body.data.tokens.accessToken).toBeDefined();
    expect(res.body.data.tokens.refreshToken).toBeDefined();
  });

  it('should reject registration if email is already taken', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: testEmail,
        password: testPassword,
        firstName,
        lastName,
        role: 'PATIENT',
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  // 2. LOGIN
  it('should successfully login and return tokens', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: testEmail,
        password: testPassword,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.tokens.accessToken).toBeDefined();
    expect(res.body.data.tokens.refreshToken).toBeDefined();

    accessToken = res.body.data.tokens.accessToken;
    refreshToken = res.body.data.tokens.refreshToken;
  });

  it('should reject login with incorrect credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: testEmail,
        password: 'WrongPassword@1234',
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  // 3. PROTECTED ROUTE ACCESS
  it('should allow access to GET /me with a valid token', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe(testEmail);
  });

  it('should deny access to GET /me without an authorization header', async () => {
    const res = await request(app).get('/api/v1/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  // 4. PROFILE UPDATE
  it('should allow user to update their profile', async () => {
    const res = await request(app)
      .put('/api/v1/auth/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        firstName: 'Jane',
        lastName: 'Doe',
        phoneNumber: '+919999999999',
        gender: 'FEMALE',
        bio: 'Just another integration testing bio.',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.profile.firstName).toBe('Jane');
    expect(res.body.data.profile.lastName).toBe('Doe');
    expect(res.body.data.profile.gender).toBe('FEMALE');
  });

  // 5. REFRESH TOKEN ROTATION
  it('should rotate access and refresh tokens', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();
  });
});
