import express from 'express';
import request from 'supertest';
import { requireAuth, requireAdmin } from '../src/middleware/auth';
import { errorHandler } from '../src/middleware/errorHandler';
import { signToken } from '../src/utils/token';

// A tiny app that exercises the middleware in isolation from real routes.
function buildApp() {
  const app = express();
  app.get('/protected', requireAuth, (req, res) => res.json({ user: req.user }));
  app.get('/admin', requireAuth, requireAdmin, (_req, res) => res.json({ ok: true }));
  app.use(errorHandler);
  return app;
}

const app = buildApp();
const userToken = signToken({ userId: 1, role: 'USER' });
const adminToken = signToken({ userId: 2, role: 'ADMIN' });

describe('requireAuth', () => {
  it('rejects a request without a token with 401', async () => {
    const response = await request(app).get('/protected');

    expect(response.status).toBe(401);
  });

  it('rejects a malformed or tampered token with 401', async () => {
    const response = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${userToken}tampered`);

    expect(response.status).toBe(401);
  });

  it('rejects a header without the Bearer scheme with 401', async () => {
    const response = await request(app).get('/protected').set('Authorization', userToken);

    expect(response.status).toBe(401);
  });

  it('attaches the user to the request for a valid token', async () => {
    const response = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({ userId: 1, role: 'USER' });
  });
});

describe('requireAdmin', () => {
  it('rejects a normal user with 403', async () => {
    const response = await request(app).get('/admin').set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(403);
  });

  it('allows an admin through', async () => {
    const response = await request(app).get('/admin').set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
  });
});
