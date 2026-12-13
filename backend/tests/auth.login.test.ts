import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import { resetDatabase, disconnectDatabase } from './helpers/db';

const credentials = { email: 'ravi@example.com', password: 'secret123' };

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await resetDatabase();
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ravi Kumar', ...credentials });
  });
  afterAll(disconnectDatabase);

  it('returns 200 with a JWT and the public user for valid credentials', async () => {
    const response = await request(app).post('/api/auth/login').send(credentials);

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({ email: credentials.email, role: 'USER' });
    expect(response.body.user).not.toHaveProperty('passwordHash');
  });

  it('issues a token that carries the user id and role', async () => {
    const response = await request(app).post('/api/auth/login').send(credentials);

    const payload = jwt.verify(response.body.token, process.env.JWT_SECRET as string) as jwt.JwtPayload;
    expect(payload.sub).toBe(String(response.body.user.id));
    expect(payload.role).toBe('USER');
  });

  it('treats the email case-insensitively', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ ...credentials, email: 'RAVI@example.com' });

    expect(response.status).toBe(200);
  });

  it('rejects a wrong password with 401', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ ...credentials, password: 'wrong-password' });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Invalid email or password');
  });

  it('rejects an unknown email with the same 401 message', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'secret123' });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Invalid email or password');
  });

  it('rejects a request with missing fields with 400', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: credentials.email });

    expect(response.status).toBe(400);
  });
});
