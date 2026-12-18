import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import { LAMBDA_SANDBOX_MAX_RESULT_BYTES } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-max-result-bytes.constant';
import { runLambdaSandboxChild } from 'src/engine/core-modules/lambda-sandbox/utils/run-lambda-sandbox-child.util';

const CHILD_SCRIPTS = {
  echo: `
    let input = '';
    process.stdin.on('data', (chunk) => (input += chunk));
    process.stdin.on('end', () => {
      require('fs').writeSync(3, JSON.stringify({ type: 'succeeded', result: JSON.parse(input) }));
    });
  `,
  hang: 'setInterval(() => undefined, 1_000);',
  oversized: `require('fs').writeSync(3, 'x'.repeat(${LAMBDA_SANDBOX_MAX_RESULT_BYTES + 1}));`,
  crash: "console.error('parser exploded'); process.exit(1);",
  nullResult: `require('fs').writeSync(3, JSON.stringify({ type: 'succeeded', result: null }));`,
};

describe('runLambdaSandboxChild', () => {
  let scriptDirectory: string;

  const run = (scriptName: keyof typeof CHILD_SCRIPTS, timeoutMs = 10_000) =>
    runLambdaSandboxChild({
      entryPath: join(scriptDirectory, `${scriptName}.js`),
      payload: { name: 'Acme' },
      timeoutMs,
    });

  beforeAll(async () => {
    jest.useRealTimers();
    scriptDirectory = await fs.mkdtemp(join(tmpdir(), 'run-sandbox-child-'));

    for (const [scriptName, script] of Object.entries(CHILD_SCRIPTS)) {
      await fs.writeFile(join(scriptDirectory, `${scriptName}.js`), script);
    }
  });

  afterAll(async () => {
    await fs.rm(scriptDirectory, { recursive: true, force: true });
  });

  it('should pass the payload in and return the result', async () => {
    expect(await run('echo')).toEqual({
      type: 'succeeded',
      result: { name: 'Acme' },
    });
  });

  it('should stop a child that runs past its timeout', async () => {
    expect(await run('hang', 500)).toEqual({ type: 'timedOut' });
  });

  it('should stop a child whose result is too large', async () => {
    expect(await run('oversized')).toEqual({
      type: 'failed',
      reason: `The result is larger than ${LAMBDA_SANDBOX_MAX_RESULT_BYTES} bytes`,
    });
  });

  it('should report what the child printed when it crashes', async () => {
    const outcome = await run('crash');

    expect(outcome.type).toBe('failed');
    expect(outcome).toMatchObject({
      reason: expect.stringContaining('parser exploded'),
    });
  });

  it('should treat an empty result as a failure', async () => {
    expect((await run('nullResult')).type).toBe('failed');
  });
});
