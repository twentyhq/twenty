import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import {
  assertFreePort,
  createTargets,
  requestSandbox,
  serveTargets,
  waitForFreePort,
} from '../targets.mjs';

function directory(t) {
  const root = mkdtempSync(join(tmpdir(), 'tw-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  return root;
}

test('one target describes the app, queue and client tools', async (t) => {
  const root = directory(t);
  const env = await createTargets(root, root);
  assert.equal(env.REDIS_QUEUE_URL, env.REDIS_URL);
  assert.equal(env.EVAL_SERVER, env.SERVER_URL);
  assert.equal(env.EVAL_ORIGIN, env.FRONTEND_URL);
  assert.equal(env.NODE_PORT, new URL(env.SERVER_URL).port);
  const database = new URL(env.PG_DATABASE_URL);
  assert.equal(database.port, env.PGPORT);
  assert.equal(database.hostname, env.PGHOST);
  assert.equal(database.pathname, '/' + env.EVAL_DB);
  assert.equal(database.password, env.PGPASSWORD);
  assert.equal(env.OPENAI_API_KEY, undefined);
  assert.equal(
    new Set([env.PGPORT, env.NODE_PORT, new URL(env.REDIS_URL).port]).size,
    3,
  );

  writeFileSync(join(root, '.env'), '');
  await assert.rejects(createTargets(root, root), /clean server build/);
});

test('refuse any reset with missing or inconsistent targets before touching services', async (t) => {
  const root = directory(t);
  const env = await createTargets(root, root);
  let resets = 0;
  const stop = await serveTargets(env, {
    reset: () => {
      resets++;
    },
  });
  t.after(stop);
  for (const change of [
    { EVAL_DB: 'default' },
    { PGHOST: 'localhost' },
    { EVAL_TEMPLATE_DB: undefined },
    { REDIS_QUEUE_URL: 'redis://127.0.0.1:6379' },
    { STORAGE_LOCAL_PATH: '/tmp' },
    { NODE_PORT: '3000' },
    { PG_DATABASE_URL: undefined },
  ]) {
    await assert.rejects(
      requestSandbox('reset', { ...env, ...change }),
      /rejected/,
    );
  }
  await assert.rejects(requestSandbox('template', env), /rejected/);
  assert.equal(resets, 0);
  await requestSandbox('reset', env);
  assert.equal(resets, 1);
});

test('only registered sandbox operations can be requested', async (t) => {
  const root = directory(t);
  const env = await createTargets(root, root);
  const called = [];
  const stop = await serveTargets(env, {
    start: () => called.push('start'),
    stop: () => called.push('stop'),
    check: () => called.push('check'),
    template: () => called.push('template'),
    helper: () => called.push('helper'),
  });
  t.after(stop);
  for (const action of ['helper', 'check extra', 'reset', 'constructor']) {
    await assert.rejects(requestSandbox(action, env), /rejected/);
  }
  for (const action of ['start', 'check', 'stop', 'template']) {
    await requestSandbox(action, env);
  }
  assert.deepEqual(called, ['start', 'check', 'stop', 'template']);
});

async function occupyPort(t) {
  const server = createServer().listen(0, '127.0.0.1');
  t.after(() => {
    if (server.listening) server.close();
  });
  await once(server, 'listening');
  return server;
}

test('an occupied app port stops startup', async (t) => {
  const server = await occupyPort(t);
  await assert.rejects(assertFreePort(server.address().port), {
    code: 'EADDRINUSE',
  });
});

test('reset waits for the old server to release its port', async (t) => {
  const server = await occupyPort(t);
  const port = server.address().port;
  const timer = setTimeout(() => server.close(), 20);
  t.after(() => clearTimeout(timer));
  await waitForFreePort(port);
  await assertFreePort(port);
});

test('reset fails with the original error if the port stays busy', async (t) => {
  const server = await occupyPort(t);
  await assert.rejects(waitForFreePort(server.address().port, undefined, 75), {
    code: 'EADDRINUSE',
  });
  assert.ok(server.listening);
});

test('shutdown cancels a pending port retry', async (t) => {
  const server = await occupyPort(t);
  const signal = AbortSignal.timeout(20);
  await assert.rejects(waitForFreePort(server.address().port, signal), {
    name: 'AbortError',
  });
});

test('reset propagates other port errors without retrying', async () => {
  await assert.rejects(waitForFreePort(-1, AbortSignal.timeout(100)), {
    code: 'ERR_SOCKET_BAD_PORT',
  });
});
