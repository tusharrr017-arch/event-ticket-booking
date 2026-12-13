import request from 'supertest';
import app from '../src/app';
import { prisma, resetDatabase, disconnectDatabase } from './helpers/db';

const validUser = {
  name: 'Asha Verma',
  email: 'asha@example.com',
  password: 'secret123',
};

describe('POST /api/auth/register', () => {
  beforeEach(resetDatabase);
  afterAll(disconnectDatabase);

  it('creates a user and returns 201 without exposing the password', async () => {
    const response = await request(app).post('/api/auth/register').send(validUser);

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: 'Asha Verma',
      email: 'asha@example.com',
      role: 'USER',
    });
    expect(response.body.user.id).toEqual(expect.any(Number));
    expect(response.body.user).not.toHaveProperty('password');
    expect(response.body.user).not.toHaveProperty('passwordHash');
  });

  it('stores a hashed password, never the plain text', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const stored = await prisma.user.findUnique({ where: { email: validUser.email } });
    expect(stored).not.toBeNull();
    expect(stored!.passwordHash).not.toBe(validUser.password);
  });

  it('always registers as USER even if a role is sent', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, role: 'ADMIN' });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('USER');
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const response = await request(app).post('/api/auth/register').send(validUser);

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/email/i);
  });

  it.each([
    ['a missing name', { ...validUser, name: '' }],
    ['an invalid email', { ...validUser, email: 'not-an-email' }],
    ['a password shorter than 6 characters', { ...validUser, password: '123' }],
  ])('rejects %s with 400', async (_case, body) => {
    const response = await request(app).post('/api/auth/register').send(body);

    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });
});
