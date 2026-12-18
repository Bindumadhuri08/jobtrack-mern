import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app, registerUser, validApplication } from './helpers.js';
import { Application } from '../src/models/Application.js';

let alice;
let bob;

beforeEach(async () => {
  alice = await registerUser({ name: 'Alice' });
  bob = await registerUser({ name: 'Bob' });
});

const create = (who, body = validApplication()) =>
  request(app).post('/api/applications').set('Authorization', who.auth).send(body);

describe('authentication', () => {
  it('requires a token for every application route', async () => {
    const res = await request(app).get('/api/applications');
    expect(res.status).toBe(401);
  });
});

describe('create', () => {
  it('creates an application owned by the caller', async () => {
    const res = await create(alice);

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ company: 'Frigga Cloud', status: 'applied', user: alice.user.id });

    const stored = await Application.findById(res.body.data.id);
    expect(stored.user.toString()).toBe(alice.user.id);
  });

  it('ignores an attempt to set another owner', async () => {
    const res = await create(alice, validApplication({ user: bob.user.id }));
    expect(res.status).toBe(201);
    expect(res.body.data.user).toBe(alice.user.id);
  });

  it('validates required fields, enums, URL and dates', async () => {
    const res = await create(alice, {
      company: '  ',
      status: 'hired',
      jobUrl: 'ftp://x',
      appliedDate: 'not-a-date',
    });

    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['company', 'position', 'status', 'jobUrl', 'appliedDate']));
    expect(await Application.countDocuments()).toBe(0);
  });

  it('rejects a follow-up date before the applied date', async () => {
    const res = await create(alice, validApplication({ appliedDate: '2026-12-10', followUpDate: '2026-12-01' }));
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('followUpDate');
  });

  it('treats an empty follow-up date from a form as "none"', async () => {
    const res = await create(alice, validApplication({ followUpDate: '' }));
    expect(res.status).toBe(201);
    expect(res.body.data.followUpDate).toBeNull();
  });
});

describe('list', () => {
  beforeEach(async () => {
    await create(alice, validApplication({ company: 'Alpha', position: 'Backend Dev', status: 'applied' }));
    await create(alice, validApplication({ company: 'Beta', position: 'React Dev', status: 'interview' }));
    await create(alice, validApplication({ company: 'Gamma C++', position: 'Systems', status: 'rejected' }));
    await create(bob, validApplication({ company: 'Bob Corp' }));
  });

  const list = (query = '') => request(app).get(`/api/applications${query}`).set('Authorization', alice.auth);

  it("returns only the caller's applications with pagination meta", async () => {
    const res = await list();
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data.map((a) => a.company)).not.toContain('Bob Corp');
    expect(res.body.meta).toEqual({ page: 1, limit: 10, total: 3, pages: 1 });
  });

  it('filters by status', async () => {
    const res = await list('?status=interview');
    expect(res.body.data.map((a) => a.company)).toEqual(['Beta']);
  });

  it('searches company and position case-insensitively, treating regex characters literally', async () => {
    expect((await list('?search=react')).body.data.map((a) => a.company)).toEqual(['Beta']);
    expect((await list(`?search=${encodeURIComponent('C++')}`)).body.data.map((a) => a.company)).toEqual(['Gamma C++']);
    expect((await list(`?search=${encodeURIComponent('.*')}`)).body.data).toHaveLength(0);
  });

  it('sorts and paginates', async () => {
    const page1 = await list('?sort=company&limit=2&page=1');
    const page2 = await list('?sort=company&limit=2&page=2');
    expect(page1.body.data.map((a) => a.company)).toEqual(['Alpha', 'Beta']);
    expect(page2.body.data.map((a) => a.company)).toEqual(['Gamma C++']);
    expect(page1.body.meta.pages).toBe(2);
  });

  it('rejects invalid query parameters', async () => {
    const res = await list('?status=unknown&limit=500');
    expect(res.status).toBe(400);
  });
});

describe('read, update, delete', () => {
  let appId;
  beforeEach(async () => {
    appId = (await create(alice)).body.data.id;
  });

  it('reads one application', async () => {
    const res = await request(app).get(`/api/applications/${appId}`).set('Authorization', alice.auth);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(appId);
  });

  it("returns 404 (not 403) for another user's application, so ids are not leaked", async () => {
    const read = await request(app).get(`/api/applications/${appId}`).set('Authorization', bob.auth);
    const update = await request(app).patch(`/api/applications/${appId}`).set('Authorization', bob.auth).send({ status: 'offer' });
    const remove = await request(app).delete(`/api/applications/${appId}`).set('Authorization', bob.auth);

    expect([read.status, update.status, remove.status]).toEqual([404, 404, 404]);
    expect((await Application.findById(appId)).status).toBe('applied');
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/applications/123').set('Authorization', alice.auth);
    expect(res.status).toBe(400);
  });

  it('partially updates only the sent fields', async () => {
    const res = await request(app)
      .patch(`/api/applications/${appId}`)
      .set('Authorization', alice.auth)
      .send({ status: 'interview', notes: 'Round 1 on Monday' });

    expect(res.status).toBe(200);
    const stored = await Application.findById(appId);
    expect(stored).toMatchObject({ status: 'interview', notes: 'Round 1 on Monday', company: 'Frigga Cloud' });
  });

  it('rejects an empty update', async () => {
    const res = await request(app).patch(`/api/applications/${appId}`).set('Authorization', alice.auth).send({});
    expect(res.status).toBe(400);
  });

  it('checks the date rule against the stored applied date', async () => {
    // Stored appliedDate is 2026-12-01; only followUpDate is sent.
    const res = await request(app)
      .patch(`/api/applications/${appId}`)
      .set('Authorization', alice.auth)
      .send({ followUpDate: '2026-11-20' });
    expect(res.status).toBe(400);
  });

  it('deletes an application', async () => {
    const res = await request(app).delete(`/api/applications/${appId}`).set('Authorization', alice.auth);
    expect(res.status).toBe(204);
    expect(await Application.findById(appId)).toBeNull();
  });
});

describe('GET /api/applications/stats', () => {
  it('counts by status, computes response rate and lists due follow-ups', async () => {
    const soon = new Date(Date.now() + 2 * 86_400_000).toISOString();
    const later = new Date(Date.now() + 30 * 86_400_000).toISOString();
    const past = new Date(Date.now() - 20 * 86_400_000).toISOString();

    await create(alice, validApplication({ status: 'wishlist', appliedDate: past }));
    await create(alice, validApplication({ status: 'applied', appliedDate: past, followUpDate: soon }));
    await create(alice, validApplication({ status: 'applied', appliedDate: past, followUpDate: later }));
    await create(alice, validApplication({ status: 'interview', appliedDate: past }));
    await create(alice, validApplication({ status: 'rejected', appliedDate: past, followUpDate: soon }));
    await create(bob, validApplication({ status: 'offer' }));

    const res = await request(app).get('/api/applications/stats').set('Authorization', alice.auth);

    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(5);
    expect(res.body.data.byStatus).toEqual({ wishlist: 1, applied: 2, interview: 1, offer: 0, rejected: 1 });
    // 4 submitted (non-wishlist), 2 got a response (interview + rejected) => 50%
    expect(res.body.data.responseRate).toBe(50);
    // Only the active one due within 7 days; the rejected one and the far one are excluded.
    expect(res.body.data.followUps).toHaveLength(1);
    expect(res.body.data.recent).toHaveLength(5);
  });

  it('returns zeros for a new user', async () => {
    const res = await request(app).get('/api/applications/stats').set('Authorization', bob.auth);
    expect(res.body.data).toMatchObject({ total: 0, responseRate: 0, followUps: [], recent: [] });
  });
});
