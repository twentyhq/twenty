import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { RunError, privateDir, readJson } from './files.mjs';
import {
  assertFreePort,
  createTargets,
  redisCommand,
  serveTargets,
  waitForFreePort,
} from './targets.mjs';

const APP = fileURLToPath(
  new URL('../../.claude/hillclimb/_shared/app.sh', import.meta.url),
);
const TWENTY = new URL(
  '../../.claude/hillclimb/_shared/twenty.mjs',
  import.meta.url,
);
const SKILLS =
  'src/engine/workspace-manager/twenty-standard-application/utils/skill-metadata/create-standard-flat-skill-metadata.util.ts';
const QUEUE = Buffer.from('ai-stream-queue').toString('base64');

function hashTree(path, hash = createHash('sha256')) {
  const stat = lstatSync(path);
  if (stat.isDirectory()) {
    hash.update('directory\0');
    for (const name of readdirSync(path).sort()) {
      hash.update(name).update('\0');
      hashTree(join(path, name), hash);
    }
    hash.update('\0');
  } else if (stat.isFile() && stat.nlink === 1) {
    hash
      .update('file\0')
      .update(String(stat.size))
      .update('\0')
      .update(readFileSync(path));
  } else {
    throw new RunError('Expected private seed files without links');
  }
  return hash;
}

function readSkills(serverDir) {
  const path = join(serverDir, SKILLS);
  const ts = createRequire(path)('typescript');
  const tree = ts.createSourceFile(
    path,
    readFileSync(path, 'utf8'),
    ts.ScriptTarget.Latest,
  );
  const skills = new Map();
  function visit(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const fields = Object.fromEntries(
        node.properties
          .filter(
            (p) =>
              p.name && p.initializer && ts.isStringLiteralLike(p.initializer),
          )
          .map((p) => [p.name.getText(tree), p.initializer.text]),
      );
      if (fields.skillName && fields.content)
        skills.set(fields.skillName, fields.content);
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  if (!skills.size)
    throw new RunError('No standard skills found in server checkout');
  return skills;
}

export function serverBuildDigest(serverDir) {
  if (existsSync(join(serverDir, '.env')))
    throw new RunError('Use a clean server build without .env');
  const hash = hashTree(join(serverDir, 'dist'));
  hashTree(join(serverDir, 'package.json'), hash);
  return hashTree(join(serverDir, '../../yarn.lock'), hash).digest('hex');
}

export function verifySnapshot({ runDir, config }) {
  const inputs = join(runDir, 'inputs');
  const snapshotSha = hashTree(
    join(inputs, 'storage'),
    hashTree(join(inputs, 'apple.dump')),
  ).digest('hex');
  const skillsSha = hashTree(join(config.serverDir, SKILLS)).digest('hex');
  return { snapshotSha, skillsSha };
}

async function stop(child) {
  if (!child?.pid) return;
  const kill = (signal) => {
    try {
      process.kill(-child.pid, signal);
    } catch (error) {
      if (error.code !== 'ESRCH') throw error;
    }
  };
  kill('SIGTERM');
  if (child.exitCode === null && !child.signalCode) {
    const force = setTimeout(() => kill('SIGKILL'), 5000);
    try {
      await once(child, 'exit');
    } finally {
      clearTimeout(force);
    }
  }
  // Bash can exit before the HTTP server and queue worker.
  kill('SIGKILL');
}

async function waitFor(child, ready, signal, timeout = 30_000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    signal.throwIfAborted();
    if (child.exitCode !== null || child.signalCode)
      throw new RunError('Sandbox process exited');
    if (await ready()) return;
    await sleep(200, undefined, { signal });
  }
  throw new RunError('Sandbox readiness timed out');
}

export async function startServices(
  { runDir, config, workDir, signal },
  preparing = false,
) {
  const log = openSync(join(workDir, 'sandbox.log'), 'ax', 0o600);
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'tw-')));
  const pg = join(root, 'pg');
  const controller = new AbortController();
  const stopped = signal
    ? AbortSignal.any([signal, controller.signal])
    : controller.signal;
  let postgres, redis, app, control, closed;
  const close = () =>
    (closed ??= (async () => {
      controller.abort();
      await control?.();
      await stop(app);
      await Promise.all([stop(redis), stop(postgres)]);
      closeSync(log);
      rmSync(root, { force: true, recursive: true });
    })());
  try {
    const env = await createTargets(root, config.serverDir);
    const opts = { env, cwd: root, stdio: ['ignore', log, log] };
    const call = (file, args, input) =>
      execFileSync(file, args, {
        env,
        cwd: root,
        input,
        stdio: ['pipe', 'pipe', log],
        encoding: 'utf8',
        timeout: 120_000,
      }).trim();
    const sql = (statement, database = 'postgres') =>
      call(
        'psql',
        ['-XAtq', '-v', 'ON_ERROR_STOP=1', '-d', database],
        statement,
      );
    const cache = (...args) => call('redis-cli', redisCommand(env, ...args));
    const launch = async (command, args, options = opts) => {
      stopped.throwIfAborted();
      const child = spawn(command, args, { ...options, detached: true });
      await once(child, 'spawn');
      return child;
    };
    const command = async (args, cwd = root) => {
      const child = await launch(process.execPath, args, { ...opts, cwd });
      try {
        const [code] = await once(child, 'exit', {
          signal: AbortSignal.any([stopped, AbortSignal.timeout(900_000)]),
        });
        if (code !== 0)
          throw new RunError(
            'Seed preparation failed, see private sandbox log',
          );
      } finally {
        await stop(child);
      }
    };
    const passwordPath = join(root, 'pw');
    writeFileSync(passwordPath, env.PGPASSWORD, { mode: 0o600 });
    call('initdb', [
      '-D',
      pg,
      '-U',
      'postgres',
      '--no-locale',
      '-E',
      'UTF8',
      '--auth=scram-sha-256',
      '--pwfile',
      passwordPath,
    ]);
    rmSync(passwordPath);
    postgres = await launch('postgres', [
      '-D',
      pg,
      '-h',
      env.PGHOST,
      '-p',
      env.PGPORT,
      '-k',
      '',
    ]);
    await waitFor(
      postgres,
      () => {
        try {
          return sql('SHOW data_directory') === pg;
        } catch {
          return false;
        }
      },
      stopped,
    );

    const startRedis = async () => {
      const path = join(root, 'redis.conf');
      writeFileSync(path, `requirepass ${env.REDISCLI_AUTH}\n`, {
        mode: 0o600,
      });
      redis = await launch('redis-server', [
        path,
        '--bind',
        env.PGHOST,
        '--port',
        new URL(env.REDIS_URL).port,
        '--save',
        '',
        '--appendonly',
        'no',
      ]);
      await waitFor(
        redis,
        () => {
          try {
            return cache('PING') === 'PONG';
          } catch {
            return false;
          }
        },
        stopped,
      );
    };
    await startRedis();

    const guard = () => {
      stopped.throwIfAborted();
      if (
        sql('SHOW data_directory') !== pg ||
        !cache('INFO', 'server')
          .split(/\r?\n/)
          .includes(`process_id:${redis.pid}`)
      ) {
        throw new RunError('Unexpected service owner');
      }
    };
    const stopApp = async () => {
      await stop(app);
      app = undefined;
    };
    const ready = async () => {
      const response = await fetch(env.EVAL_SERVER + '/healthz', {
        signal: AbortSignal.timeout(3000),
      }).catch(() => null);
      await response?.body?.cancel();
      if (!response?.ok) return false;
      const name = 'name=' + env.REDIS_QUEUE_PREFIX + ':' + QUEUE;
      return cache('CLIENT', 'LIST')
        .split(/\s+/)
        .some((field) => field === name || field.startsWith(name + ':w:'));
    };
    const start = async () => {
      guard();
      if (app || existsSync(join(env.EVAL_SERVER_DIR, '.env')))
        throw new RunError('Unsafe app target');
      await assertFreePort(env.NODE_PORT);
      const appEnv = { ...env };
      if (!preparing && process.env.OPENAI_API_KEY)
        appEnv.OPENAI_API_KEY = process.env.OPENAI_API_KEY;
      app = await launch('bash', [APP], { ...opts, env: appEnv });
      await waitFor(app, ready, stopped, 300_000);
    };
    const check = async () => {
      if (!app || app.exitCode !== null || app.signalCode || !(await ready())) {
        throw new RunError('Twenty server or AI queue worker unavailable');
      }
    };
    const reset = async () => {
      await stopApp();
      await waitForFreePort(env.NODE_PORT, stopped);
      guard();
      await stop(redis);
      await startRedis();
      guard();
      sql(
        'DROP DATABASE IF EXISTS eval_run WITH (FORCE); CREATE DATABASE eval_run TEMPLATE eval_seed;',
      );
      rmSync(env.STORAGE_LOCAL_PATH, { recursive: true, force: true });
      cpSync(join(runDir, 'inputs/storage'), env.STORAGE_LOCAL_PATH, {
        recursive: true,
      });
    };
    const template = () => {
      guard();
      sql('CREATE DATABASE eval_seed TEMPLATE eval_run;');
    };
    control = await serveTargets(env, {
      start,
      stop: stopApp,
      check,
      ...(preparing ? { template } : { reset }),
    });
    guard();
    return { env: { ...env }, close, guard, sql, call, command };
  } catch (error) {
    await close();
    throw error;
  }
}

async function createSandbox(options, preparing) {
  const { config, runDir } = options;
  const { env, close, guard, sql, call, command } = await startServices(
    options,
    preparing,
  );
  try {
    const database = preparing ? env.EVAL_DB : env.EVAL_TEMPLATE_DB;
    sql(`CREATE DATABASE ${database}`);
    const seed = preparing
      ? config.seedDump
      : join(runDir, 'inputs/apple.dump');
    if (seed) {
      if (!lstatSync(seed).isFile())
        throw new RunError('Expected a regular PostgreSQL dump file');
      call('pg_restore', [
        '--exit-on-error',
        '--no-owner',
        '--no-privileges',
        '-d',
        database,
        seed,
      ]);
      if (preparing && config.seedStorage) {
        hashTree(config.seedStorage);
        cpSync(config.seedStorage, env.STORAGE_LOCAL_PATH, { recursive: true });
      }
    } else {
      for (const args of [
        ['dist/database/scripts/setup-db.js'],
        [
          'dist/command/command.js',
          'run-instance-commands',
          '--force',
          '--include-slow',
        ],
        ['dist/command/command.js', 'cache:flush'],
        ['dist/command/command.js', 'workspace:seed:dev'],
      ])
        await command(args, env.EVAL_SERVER_DIR);
    }
    guard();
    const fixture = sql(
      `SELECT to_regclass('workspace_1wgvd1injqtife6y4rvfbu3h5.company') IS NOT NULL
      AND EXISTS (SELECT 1 FROM core.workspace WHERE id='20202020-1c25-4d02-bf25-6aeccf7ea419');`,
      database,
    );
    if (fixture !== 't') throw new RunError('Missing seeded Apple workspace');
    // The seeded skill rows must match the evaluated build, including for a reused snapshot.
    const skills = readSkills(env.EVAL_SERVER_DIR);
    const changes = ['BEGIN;', 'DELETE FROM core."signingKey";'];
    for (const [name, content] of skills) {
      if (!/^[a-z-]+$/.test(name) || content.includes('$skill$'))
        throw new RunError('Unsafe skill literal');
      changes.push(`UPDATE core.skill SET content=$skill$${content}$skill$
        WHERE name='${name}' AND "isActive" AND overrides IS NULL;`);
    }
    sql([...changes, 'COMMIT;'].join('\n'), database);
    const actual = sql(
      `SELECT name, md5(content) FROM core.skill WHERE "isActive" AND overrides IS NULL
      AND "workspaceId"='20202020-1c25-4d02-bf25-6aeccf7ea419';`,
      database,
    );
    const expected = [...skills].map(
      ([name, text]) =>
        name + '|' + createHash('md5').update(text).digest('hex'),
    );
    if (actual.split('\n').sort().join('\n') !== expected.sort().join('\n')) {
      throw new RunError('Seeded skills do not match the evaluated build');
    }
    if (preparing) {
      await command([
        '--input-type=module',
        '-e',
        `import { makeTemplate } from ${JSON.stringify(TWENTY.href)}; await makeTemplate()`,
      ]);
      sql('DELETE FROM core."signingKey";', env.EVAL_TEMPLATE_DB);
      const inputs = privateDir(runDir, 'inputs');
      call('pg_dump', [
        '-Fc',
        '-f',
        join(inputs, 'apple.dump'),
        env.EVAL_TEMPLATE_DB,
      ]);
      mkdirSync(env.STORAGE_LOCAL_PATH, { recursive: true });
      hashTree(env.STORAGE_LOCAL_PATH);
      cpSync(env.STORAGE_LOCAL_PATH, join(inputs, 'storage'), {
        recursive: true,
      });
    }
    return { env: { ...env }, close };
  } catch (error) {
    await close();
    throw error;
  }
}

export async function prepareSandbox({ runDir, config, signal }) {
  if (config.seedRunDir) {
    if (config.seedDump || config.seedStorage)
      throw new RunError('Specify a single seed source');
    const source = config.seedRunDir;
    const { snapshotSha } = readJson(source, 'inputs/metadata.json');
    if (
      verifySnapshot({ runDir: source, config }).snapshotSha !== snapshotSha
    ) {
      throw new RunError('Changed input snapshot');
    }
    const inputs = privateDir(runDir, 'inputs');
    for (const name of ['apple.dump', 'storage']) {
      cpSync(join(source, 'inputs', name), join(inputs, name), {
        recursive: true,
        force: false,
        errorOnExist: true,
      });
    }
    const copy = verifySnapshot({ runDir, config });
    if (copy.snapshotSha !== snapshotSha)
      throw new RunError('Snapshot transfer failed');
    return copy;
  }
  if (config.seedStorage && !config.seedDump)
    throw new RunError('Storage requires a seed dump');
  const sandbox = await createSandbox(
    { runDir, config, workDir: runDir, signal },
    true,
  );
  await sandbox.close();
  return verifySnapshot({ runDir, config });
}

export async function openSandbox(options) {
  return createSandbox(options, false);
}
