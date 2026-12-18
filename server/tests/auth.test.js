import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app, registerUser } from './helpers.js';
import { User } from '../src/models/User.js';
import { env } from '../src/config/env.js';

describe('POST /api/auth/register', () => {
  it('creates a user, hashes the password and returns a token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Asha', email: 'Asha@Example.com ', password: 'Secret123' });

    expect(res.status).toBe(201);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user).toMatchObject({ name: 'Asha', email: 'asha@example.com' });
    expect(res.body.data.user.password).toBeUndefined();

    // Database check: stored password is a bcrypt hash, not the plain text.
    const stored = await User.findOne({ email: 'asha@example.com' }).select('+password');
    expect(stored.password).not.toBe('Secret123');
    expect(stored.password).toMatch(/^\$2[aby]\$/);
  });

  it('rejects invalid input with field-level details', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Validation failed');
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it('rejects a duplicate email with 409', async () => {
    await registerUser({ email: 'dup@example.com' });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Other', email: 'DUP@example.com', password: 'Passw0rd!' });

    expect(res.status).toBe(409);
    expect(await User.countDocuments({ email: 'dup@example.com' })).toBe(1);
  });

  it('returns 400 for a malformed JSON body', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"name": ');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/not valid JSON/);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with correct credentials', async () => {
    const { user, password } = await registerUser();
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password });

    expect(res.status).toBe(200);
    expect(res.body.data.user.id).toBe(user.id);
    expect(jwt.verify(res.body.data.token, env.JWT_SECRET).sub).toBe(user.id);
  });

  it('uses the same 401 message for a wrong password and an unknown email', async () => {
    const { user } = await registerUser();
    const wrongPassword = await request(app).post('/api/auth/login').send({ email: user.email, password: 'nope12345' });
    const unknownEmail = await request(app).post('/api/auth/login').send({ email: 'ghost@example.com', password: 'nope12345' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error.message).toBe(unknownEmail.body.error.message);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the current user for a valid token', async () => {
    const { user, auth } = await registerUser();
    const res = await request(app).get('/api/auth/me').set('Authorization', auth);
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(user.email);
  });

  it('rejects missing, invalid and expired tokens', async () => {
    const { user } = await registerUser();
    const expired = jwt.sign({ sub: user.id }, env.JWT_SECRET, { expiresIn: -10 });

    const none = await request(app).get('/api/auth/me');
    const bad = await request(app).get('/api/auth/me').set('Authorization', 'Bearer garbage');
    const old = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);

    expect(none.status).toBe(401);
    expect(bad.status).toBe(401);
    expect(old.status).toBe(401);
    expect(old.body.error.message).toMatch(/expired/i);
  });

  it('rejects a valid token whose user was deleted', async () => {
    const { user, auth } = await registerUser();
    await User.deleteOne({ _id: user.id });
    const res = await request(app).get('/api/auth/me').set('Authorization', auth);
    expect(res.status).toBe(401);
  });
});

describe('general', () => {
  it('responds 404 in the standard error shape for unknown routes', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { message: 'Route not found: GET /api/nope' } });
  });

  it('has a health check', async () => {
    const res = await request(app).get('/api/health');
    expect(res.body).toEqual({ data: { status: 'ok' } });
  });
});
