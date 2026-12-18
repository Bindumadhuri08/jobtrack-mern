import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();

let counter = 0;

/** Register a fresh user and return { token, user, auth } where auth is the header value. */
export async function registerUser(overrides = {}) {
  counter += 1;
  const body = {
    name: 'Test User',
    email: `user${counter}@example.com`,
    password: 'Passw0rd!',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(body);
  if (res.status !== 201) throw new Error(`register failed: ${JSON.stringify(res.body)}`);
  const { token, user } = res.body.data;
  return { token, user, auth: `Bearer ${token}`, password: body.password };
}

export const validApplication = (overrides = {}) => ({
  company: 'Frigga Cloud',
  position: 'Software Developer Intern',
  status: 'applied',
  location: 'Hyderabad',
  workMode: 'hybrid',
  appliedDate: '2026-12-01',
  ...overrides,
});
