import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import app from '../server/app.js';
import Issue from '../server/models/Issue.js';

const api = request(app);
const url = '/api/issues';
let db;
before(async () => {
  db = await MongoMemoryServer.create({
    binary: { version: '7.0.24' },
    instance: { args: process.platform === 'win32' ? [] : ['--nounixsocket'] },
  });
  await mongoose.connect(db.getUri('issueflow_test'));
  await Issue.init();
});
beforeEach(async () => {
  await Issue.deleteMany({});
});
after(async () => {
  await mongoose.disconnect();
  await db?.stop();
});

async function sample() {
  const { body } = await api.post(url).send({ title: '  Fix order filter  ' }).expect(201);
  return body;
}

test('health reports a connected database', async () => {
  await api.get('/api/health').expect(200, { connected: true });
});
test('POST normalizes a title, sets defaults and persists to MongoDB', async () => {
  const issue = await sample();
  assert.equal(issue.title, 'Fix order filter');
  assert.equal(issue.status, 'Open');
  assert.equal(issue.version, 0);
  assert.equal((await Issue.findById(issue._id)).key, issue.key);
  assert.equal((await api.get(url).expect(200)).body.length, 1);
  assert.equal((await api.get(url + '/' + issue._id).expect(200)).body.key, issue.key);
});
test('rejects missing, blank, oversized and invalid values without a write', async () => {
  for (const body of [
    {},
    { title: '   ' },
    { title: 'a'.repeat(121) },
    { title: 'Fix typo', priority: 'Unknown' },
    { title: 'Fix typo', history: [] },
  ]) {
    await api.post(url).send(body).expect(400);
  }
  assert.equal(await Issue.countDocuments(), 0);
});
test('PATCH rejects a whitespace-only title without changing the title or version', async () => {
  const issue = await sample();
  const endpoint = url + '/' + issue._id;
  await api.patch(endpoint).send({ title: '   ', version: issue.version }).expect(400);
  const { body } = await api.get(endpoint).expect(200);
  assert.equal(body.title, issue.title);
  assert.equal(body.version, issue.version);
});
test('bad IDs, absent records, malformed JSON and unknown routes have clear errors', async () => {
  await api.get(url + '/invalid').expect(400);
  await api.get(url + '/000000000000000000000000').expect(404);
  await api.post(url).type('json').send('{').expect(400);
  await api.get('/api/unknown').expect(404);
});
test('a resolution note is required on create and on status changes', async () => {
  const issue = await sample();
  for (const status of ['Resolved', 'Closed']) {
    await api.post(url).send({ title: 'Missing note', status }).expect(400);
    await api
      .patch(url + '/' + issue._id)
      .send({ status, version: 0, resolution: '  ' })
      .expect(400);
  }
  assert.equal((await Issue.findById(issue._id)).status, 'Open');
});
test('reopening clears the current note but retains it in history', async () => {
  const issue = await sample();
  const endpoint = url + '/' + issue._id;
  await api
    .patch(endpoint)
    .send({ status: 'Resolved', resolution: 'Fixed query', version: 0 })
    .expect(200);
  const { body } = await api.patch(endpoint).send({ status: 'Open', version: 1 }).expect(200);
  assert.equal(body.resolution, '');
  assert.equal(body.history[1].note, 'Fixed query');
  assert.equal(body.history[2].summary, 'Resolved → Open');
});
test('an older edit or delete cannot erase a newer change', async () => {
  const endpoint = url + '/' + (await sample())._id;
  await api.patch(endpoint).send({ version: 0, priority: 'High' }).expect(200);
  await api.patch(endpoint).send({ version: 0, priority: 'Low' }).expect(409);
  await api.delete(endpoint).send({ version: 0 }).expect(409);
  assert.equal((await api.get(endpoint)).body.priority, 'High');
});
test('two simultaneous updates with the same version produce one winner', async () => {
  const endpoint = url + '/' + (await sample())._id;
  const results = await Promise.all(
    ['High', 'Low'].map((priority) => api.patch(endpoint).send({ priority, version: 0 })),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
});
test('DELETE checks the version and removes the issue', async () => {
  const endpoint = url + '/' + (await sample())._id;
  await api.delete(endpoint).send({}).expect(400);
  await api.delete(endpoint).send({ version: 0 }).expect(204);
  await api.get(endpoint).expect(404);
  assert.equal(await Issue.countDocuments(), 0);
});
