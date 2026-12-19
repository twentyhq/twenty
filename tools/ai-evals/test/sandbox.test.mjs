import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

import {
  prepareSandbox,
  serverBuildDigest,
  startServices,
  verifySnapshot,
} from '../sandbox.mjs';
import { redisCommand, requestSandbox } from '../targets.mjs';

function directory(t) {
  const root = mkdtempSync(join(tmpdir(), 'tw-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  return root;
}

test('build digest covers compiled code and dependencies and rejects symlinks', (t) => {
  const root = directory(t);
  const server = join(root, 'packages/twenty-server');
  mkdirSync(join(server, 'dist'), { recursive: true });
  const build = join(server, 'dist/main.js');
  const lock = join(root, 'yarn.lock');
  writeFileSync(build, 'build');
  writeFileSync(join(server, 'package.json'), '{}');
  writeFileSync(lock, 'first');
  const sha = serverBuildDigest(server);
  writeFileSync(lock, 'second');
  assert.notEqual(serverBuildDigest(server), sha);
  writeFileSync(lock, 'first');
  writeFileSync(build, 'another build');
  assert.notEqual(serverBuildDigest(server), sha);
  symlinkSync(lock, join(server, 'dist/link'));
  assert.throws(() => serverBuildDigest(server), /without links/);
});

test('reuse the same input snapshot across builds and detect tampering', async (t) => {
  const seedRunDir = directory(t);
  const serverDir = directory(t);
  const config = { serverDir, seedRunDir };
  const path = join(
    serverDir,
    'src/engine/workspace-manager/twenty-standard-application/utils/skill-metadata/create-standard-flat-skill-metadata.util.ts',
  );
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, 'baseline');
  const inputs = join(seedRunDir, 'inputs');
  mkdirSync(join(inputs, 'storage'), { recursive: true });
  writeFileSync(join(inputs, 'storage/fixture'), 'sample');
  writeFileSync(join(inputs, 'apple.dump'), 'sample dump');
  const initial = verifySnapshot({ runDir: seedRunDir, config });
  writeFileSync(join(inputs, 'metadata.json'), JSON.stringify(initial));
  writeFileSync(path, 'candidate');
  const copy = await prepareSandbox({ runDir: directory(t), config });
  assert.equal(copy.snapshotSha, initial.snapshotSha);
  assert.notEqual(copy.skillsSha, initial.skillsSha);
  writeFileSync(join(inputs, 'storage/fixture'), 'changed');
  await assert.rejects(
    prepareSandbox({ runDir: directory(t), config }),
    /Changed input/,
  );
});

const integration = {
  skip:
    process.env.EVAL_TEST_SERVICES !== '1' &&
    'set EVAL_TEST_SERVICES=1 for local PG and Redis',
};

test(
  'cold reset and shutdown preserve a second live sandbox',
  integration,
  async (t) => {
    const root = directory(t);
    const storage = join(root, 'inputs/storage');
    mkdirSync(storage, { recursive: true });
    writeFileSync(join(storage, 'sentinel'), 'clean');
    const start = async (id) => {
      const workDir = join(root, id);
      mkdirSync(workDir);
      const instance = await startServices({
        runDir: root,
        config: { serverDir: root },
        workDir,
      });
      t.after(instance.close);
      const { env, sql } = instance;
      sql('CREATE DATABASE eval_seed;');
      sql(
        `CREATE SCHEMA core; CREATE TABLE core.state(value text);
      INSERT INTO core.state VALUES ('clean'); CREATE TABLE records AS SELECT * FROM core.state;`,
        env.EVAL_TEMPLATE_DB,
      );
      await requestSandbox('reset', env);
      const cache = (...args) =>
        execFileSync('redis-cli', redisCommand(env, ...args), {
          env,
          encoding: 'utf8',
        }).trim();
      sql(
        `UPDATE core.state SET value='${id}'; UPDATE records SET value='${id}';`,
        env.EVAL_DB,
      );
      cache('SET', 'cache', id);
      cache('ZADD', 'bull:ai-stream-queue:delayed', '9999999999999', id);
      const file = join(env.STORAGE_LOCAL_PATH, 'sentinel');
      writeFileSync(file, id);
      const verify = (expected) => {
        assert.equal(
          sql('SELECT value FROM core.state', env.EVAL_DB),
          expected,
        );
        assert.equal(sql('SELECT value FROM records', env.EVAL_DB), expected);
        assert.equal(
          cache('GET', 'cache'),
          expected === 'clean' ? '' : expected,
        );
        assert.equal(
          cache('ZCARD', 'bull:ai-stream-queue:delayed'),
          expected === 'clean' ? '0' : '1',
        );
        assert.equal(readFileSync(file, 'utf8'), expected);
      };
      return { ...instance, verify };
    };
    const [a, b] = await Promise.all([start('first'), start('second')]);
    const probe = createServer().listen(Number(a.env.NODE_PORT), '127.0.0.1');
    await once(probe, 'listening');
    try {
      await assert.rejects(requestSandbox('reset', a.env), /failed/);
      a.verify('first');
      b.verify('second');
    } finally {
      probe.close();
    }
    await assert.rejects(
      requestSandbox('reset', { ...a.env, REDIS_URL: b.env.REDIS_URL }),
      /rejected/,
    );
    await assert.rejects(
      requestSandbox('reset', { ...a.env, PGPORT: b.env.PGPORT }),
      /rejected/,
    );
    await requestSandbox('reset', a.env);
    a.verify('clean');
    b.verify('second');
    await a.close();
    assert.equal(existsSync(a.env.HOME), false);
    b.verify('second');
    await b.close();
    assert.equal(existsSync(b.env.HOME), false);
  },
);
