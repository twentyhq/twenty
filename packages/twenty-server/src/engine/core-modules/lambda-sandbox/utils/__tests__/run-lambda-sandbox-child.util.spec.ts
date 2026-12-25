import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import { runLambdaSandboxChild } from 'src/engine/core-modules/lambda-sandbox/utils/run-lambda-sandbox-child.util';

const CHILD_SCRIPTS = {
  echo: `
    console.log('noise from a parser');
    process.once('message', ({ payload }) =>
      process.send({ type: 'succeeded', result: payload }),
    );
  `,
  hang: 'setInterval(() => undefined, 1_000);',
  crash: "console.error('parser exploded'); process.exit(1);",
  nullResult: `
    process.once('message', () =>
      process.send({ type: 'succeeded', result: null }),
    );
  `,
};

describe('runLambdaSandboxChild', () => {
  let scriptDirectory: string;

  const run = ({
    scriptName,
    timeoutMs = 10_000,
  }: {
    scriptName: keyof typeof CHILD_SCRIPTS;
    timeoutMs?: number;
  }) =>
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
    expect(await run({ scriptName: 'echo' })).toEqual({
      type: 'succeeded',
      result: { name: 'Acme' },
    });
  });

  it('should stop a child that runs past its timeout', async () => {
    expect(await run({ scriptName: 'hang', timeoutMs: 500 })).toEqual({
      type: 'timedOut',
    });
  });

  it('should report what the child printed when it crashes', async () => {
    const outcome = await run({ scriptName: 'crash' });

    expect(outcome.type).toBe('failed');
    expect(outcome).toMatchObject({
      reason: expect.stringContaining('parser exploded'),
    });
  });

  it('should treat an empty result as a failure', async () => {
    expect((await run({ scriptName: 'nullResult' })).type).toBe('failed');
  });
});
