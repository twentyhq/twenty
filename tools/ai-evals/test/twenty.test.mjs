import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';

import { privateDir } from '../files.mjs';
import { openSandbox, prepareSandbox } from '../sandbox.mjs';
import { requestSandbox } from '../targets.mjs';

const serverDir = process.env.EVAL_TEST_SERVER_DIR;
const runner = new URL(
  '../../../.claude/hillclimb/_shared/twenty.mjs',
  import.meta.url,
);
const startCase = ({ env }) =>
  promisify(execFile)(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `import { isolateCase } from ${JSON.stringify(runner.href)}; await isolateCase()`,
    ],
    { env, timeout: 360000 },
  );

test(
  'two live server and queue worker pairs survive independent resets',
  {
    skip:
      !serverDir &&
      'set EVAL_TEST_SERVER_DIR to a clean compiled Twenty server',
  },
  async (t) => {
    assert.ok(
      !process.env.OPENAI_API_KEY,
      'Run the smoke test without credentials',
    );
    const runDir = mkdtempSync(join(tmpdir(), 'live-'));
    const config = { serverDir: resolve(serverDir) };
    const instances = [];
    t.after(async () => {
      await Promise.all(instances.map((instance) => instance.close()));
      rmSync(runDir, { recursive: true, force: true });
    });
    await prepareSandbox({ runDir, config });
    for (const name of ['first', 'second']) {
      const workDir = privateDir(runDir, name);
      instances.push(await openSandbox({ runDir, config, workDir }));
    }
    const [first, second] = instances;
    await Promise.all(instances.map(startCase));
    await startCase(second);
    await requestSandbox('check', first.env);
    await second.close();
    await requestSandbox('check', first.env);
  },
);
