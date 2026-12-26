import { createHash, randomBytes } from 'node:crypto';
import { existsSync, realpathSync } from 'node:fs';
import { createConnection, createServer } from 'node:net';
import { once } from 'node:events';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const LOOPBACK = '127.0.0.1';

export async function assertFreePort(port) {
  const probe = createServer((socket) => socket.destroy());
  probe.listen({ host: LOOPBACK, port: Number(port) });
  await once(probe, 'listening');
  await new Promise((resolve, reject) =>
    probe.close((error) => (error ? reject(error) : resolve())),
  );
}

// The HTTP child can hold the socket briefly after its process group is killed.
export async function waitForFreePort(port, signal, timeout = 5000) {
  const deadline = performance.now() + timeout;
  while (true) {
    signal?.throwIfAborted();
    try {
      await assertFreePort(port);
      return;
    } catch (error) {
      const remaining = deadline - performance.now();
      if (error.code !== 'EADDRINUSE' || remaining <= 0) throw error;
      await sleep(Math.min(50, remaining), undefined, { signal });
    }
  }
}

export async function createTargets(root, serverDir) {
  if (Buffer.byteLength(join(root, 'control.sock')) > 103) {
    throw new Error('Sandbox socket path too long. Use a shorter TMPDIR');
  }
  const server = realpathSync(serverDir);
  if (existsSync(join(server, '.env')))
    throw new Error('Use a clean server build without .env');
  const probes = [];
  let postgres, redis, app;
  try {
    for (let i = 0; i < 3; i++) {
      const probe = createServer().listen(0, LOOPBACK);
      probes.push(probe);
      await once(probe, 'listening');
    }
    [postgres, redis, app] = probes.map((probe) =>
      String(probe.address().port),
    );
  } finally {
    await Promise.all(
      probes.map((probe) => new Promise((resolve) => probe.close(resolve))),
    );
  }
  const password = randomBytes(24).toString('hex');
  const redisPassword = randomBytes(24).toString('hex');
  const redisUrl = `redis://:${redisPassword}@${LOOPBACK}:${redis}`;
  const url = `http://${LOOPBACK}:${app}`;
  return {
    PATH: process.env.PATH,
    HOME: root,
    TZ: 'UTC',
    LC_ALL: 'C',
    NODE_ENV: 'development',
    NODE: process.execPath,
    NX_NO_CLOUD: 'true',
    APP_SECRET: randomBytes(32).toString('hex'),
    SIGN_IN_PREFILLED: 'true',
    IS_CONFIG_VARIABLES_IN_DB_ENABLED: 'false',
    IS_BILLING_ENABLED: 'false',
    ANALYTICS_ENABLED: 'false',
    TELEMETRY_ENABLED: 'false',
    EMAIL_DRIVER: 'LOGGER',
    STORAGE_TYPE: 'LOCAL',
    STORAGE_LOCAL_PATH: join(root, 'storage'),
    EVAL_SANDBOX: join(root, 'control.sock'),
    EVAL_SERVER_DIR: server,
    EVAL_APP_LOG: join(root, 'app.log'),
    EVAL_SERVER: url,
    SERVER_URL: url,
    NODE_PORT: app,
    EVAL_ORIGIN: 'http://localhost:3001',
    FRONTEND_URL: 'http://localhost:3001',
    EVAL_DB: 'eval_run',
    EVAL_TEMPLATE_DB: 'eval_seed',
    PGHOST: LOOPBACK,
    PGPORT: postgres,
    PGUSER: 'postgres',
    PGPASSWORD: password,
    PGDATABASE: 'eval_run',
    PGCONNECT_TIMEOUT: '3',
    PG_DATABASE_URL: `postgres://postgres:${password}@${LOOPBACK}:${postgres}/eval_run`,
    REDIS_URL: redisUrl,
    REDIS_QUEUE_URL: redisUrl,
    REDIS_QUEUE_PREFIX: 'bull',
    REDISCLI_AUTH: redisPassword,
  };
}

const keys = [
  'EVAL_SANDBOX',
  'EVAL_SERVER_DIR',
  'EVAL_SERVER',
  'NODE_PORT',
  'SERVER_URL',
  'EVAL_ORIGIN',
  'FRONTEND_URL',
  'EVAL_DB',
  'EVAL_TEMPLATE_DB',
  'STORAGE_LOCAL_PATH',
  'PGHOST',
  'PGPORT',
  'PGDATABASE',
  'PGUSER',
  'PGPASSWORD',
  'PG_DATABASE_URL',
  'REDIS_URL',
  'REDIS_QUEUE_URL',
  'REDIS_QUEUE_PREFIX',
  'REDISCLI_AUTH',
];
const identity = (env) =>
  createHash('sha256')
    .update(JSON.stringify(keys.map((key) => env[key])))
    .digest('hex');

async function runOperation(action, handlers) {
  if (action === 'start' && handlers.start) await handlers.start();
  else if (action === 'stop' && handlers.stop) await handlers.stop();
  else if (action === 'check' && handlers.check) await handlers.check();
  else if (action === 'template' && handlers.template)
    await handlers.template();
  else if (action === 'reset' && handlers.reset) await handlers.reset();
  else return false;

  return true;
}

// Only the parent owns the resources. The runner requests operations, never targets.
export async function serveTargets(env, actions) {
  const expected = identity(env);
  let current;
  const server = createServer({ allowHalfOpen: true }, (socket) => {
    let request = '';
    socket.on('error', () => {});
    socket.on('data', (data) => {
      request += data;
      if (request.length > 128) socket.destroy();
    });
    socket.on('end', async () => {
      const [token, action, extra] = request.split(' ');
      if (token !== expected || extra !== undefined || current) {
        socket.end('sandbox rejected request');
        return;
      }
      try {
        current = runOperation(action, actions);
        socket.end((await current) ? 'ok' : 'sandbox rejected request');
      } catch {
        socket.end(`sandbox ${action} failed`);
      } finally {
        current = undefined;
      }
    });
  });
  server.listen(env.EVAL_SANDBOX);
  await once(server, 'listening');
  return async () => {
    server.close();
    await current?.catch(() => {});
  };
}

export async function requestSandbox(action, env = process.env) {
  if (!env.EVAL_SANDBOX) throw new Error('Missing sandbox owner');
  const socket = createConnection(env.EVAL_SANDBOX);
  socket.setTimeout(360_000, () =>
    socket.destroy(new Error('sandbox request timed out')),
  );
  socket.end(`${identity(env)} ${action}`);
  let response = '';
  for await (const chunk of socket) response += chunk;
  if (response !== 'ok') throw new Error(response || 'sandbox stopped');
}

export function redisCommand(env, ...args) {
  const port = new URL(env.REDIS_QUEUE_URL).port;
  return ['-e', '-h', LOOPBACK, '-p', port, ...args];
}
