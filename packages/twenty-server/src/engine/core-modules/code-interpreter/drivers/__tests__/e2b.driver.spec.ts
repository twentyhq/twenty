import { Sandbox } from '@e2b/code-interpreter';

import { E2BDriver } from 'src/engine/core-modules/code-interpreter/drivers/e2b.driver';

jest.mock('@e2b/code-interpreter', () => ({
  Sandbox: { create: jest.fn(), list: jest.fn() },
}));

const SETUP_DURATION_MS = 5_000;
const RUN_DURATION_MS = 2_000;

const waitFor = (durationMs: number) =>
  new Promise((resolve) => setTimeout(resolve, durationMs));

const buildExecution = (error?: { value: string }) => ({
  logs: { stdout: [], stderr: [] },
  error,
});

describe('E2B code interpreter run duration', () => {
  const driver = new E2BDriver({ apiKey: 'api-key', template: 'template' });
  const runCode = jest.fn();
  const onRunEnd = jest.fn();

  const execute = () =>
    driver.execute("print('hello')", [], undefined, { onRunEnd });

  beforeEach(() => {
    jest.useFakeTimers({ advanceTimers: false });
    jest.resetAllMocks();

    jest.mocked(Sandbox.create).mockImplementation(async () => {
      await waitFor(SETUP_DURATION_MS);

      return {
        runCode,
        kill: jest.fn(),
        files: {
          write: jest.fn(),
          list: jest.fn().mockResolvedValue([]),
        },
      } as never;
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const settle = async (execution: Promise<unknown>) => {
    const settled = execution.then(
      (value) => ({ value, error: undefined }),
      (error: Error) => ({ value: undefined, error }),
    );

    await jest.advanceTimersByTimeAsync(SETUP_DURATION_MS);

    while (runCode.mock.calls.length === 0) {
      await new Promise((resolve) =>
        jest.requireActual('timers').setImmediate(resolve),
      );
    }

    await jest.advanceTimersByTimeAsync(RUN_DURATION_MS);

    return settled;
  };

  it.each([
    ['succeeds', undefined],
    ['raises an error', { value: 'ZeroDivisionError' }],
  ])(
    'reports the run time without the sandbox setup when the code %s',
    async (_, executionError) => {
      runCode.mockImplementation(async () => {
        await waitFor(RUN_DURATION_MS);

        return buildExecution(executionError);
      });

      const { value } = await settle(execute());

      expect(value).toMatchObject({ exitCode: executionError ? 1 : 0 });
      expect(onRunEnd).toHaveBeenCalledTimes(1);
      expect(onRunEnd).toHaveBeenCalledWith(RUN_DURATION_MS);
    },
  );

  it('reports the run time when the code times out', async () => {
    runCode.mockImplementation(async () => {
      await waitFor(RUN_DURATION_MS);
      throw new Error('Execution timed out');
    });

    const { error } = await settle(execute());

    expect(error?.message).toBe('Execution timed out');
    expect(onRunEnd).toHaveBeenCalledTimes(1);
    expect(onRunEnd).toHaveBeenCalledWith(RUN_DURATION_MS);
  });

  it('reports nothing when the sandbox cannot be created', async () => {
    jest
      .mocked(Sandbox.create)
      .mockRejectedValue(new Error('Sandbox creation failed'));

    await expect(execute()).rejects.toThrow('Sandbox creation failed');
    expect(onRunEnd).not.toHaveBeenCalled();
  });

  describe('in a conversation', () => {
    const IDLE_TIMEOUT_MS = 30_000;
    const sandbox = {
      runCode,
      setTimeout: jest.fn(),
      kill: jest.fn(),
      files: {
        write: jest.fn(),
        exists: jest.fn(),
        makeDir: jest.fn(),
        list: jest.fn(),
      },
    };
    const sessionDriver = new E2BDriver({
      apiKey: 'api-key',
      template: 'template',
      idleTimeoutMs: IDLE_TIMEOUT_MS,
    });

    const executeInSession = (onSessionRunEnd: jest.Mock) =>
      sessionDriver.execute(
        "print('hello')",
        [],
        { sessionId: 'workspace-id:thread-id' },
        { onRunEnd: onSessionRunEnd },
      );

    beforeEach(() => {
      jest.useRealTimers();
      sandbox.files.list.mockResolvedValue([]);
      jest.mocked(Sandbox.list).mockReturnValue({ hasNext: false } as never);
      jest.mocked(Sandbox.create).mockResolvedValue(sandbox as never);
    });

    it('does not report the time a parallel run waits for its turn', async () => {
      const RUN_MS = 100;
      let activeRuns = 0;
      let maxActiveRuns = 0;

      runCode.mockImplementation(async () => {
        activeRuns++;
        maxActiveRuns = Math.max(maxActiveRuns, activeRuns);
        await waitFor(RUN_MS);
        activeRuns--;

        return buildExecution();
      });

      const callbacks = [jest.fn(), jest.fn(), jest.fn()];

      await Promise.all(callbacks.map(executeInSession));

      expect(maxActiveRuns).toBe(1);

      for (const callback of callbacks) {
        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback.mock.calls[0][0]).toBeLessThan(RUN_MS * 2);
      }
    });

    it('still runs the next call when the previous one fails', async () => {
      runCode
        .mockRejectedValueOnce(new Error('Execution timed out'))
        .mockResolvedValueOnce(buildExecution());

      const results = await Promise.allSettled([
        executeInSession(jest.fn()),
        executeInSession(jest.fn()),
      ]);

      expect(results.map(({ status }) => status)).toEqual([
        'rejected',
        'fulfilled',
      ]);
    });

    it('lets the sandbox pause soon after the run', async () => {
      runCode.mockResolvedValue(buildExecution());

      await executeInSession(jest.fn());

      expect(sandbox.setTimeout).toHaveBeenLastCalledWith(IDLE_TIMEOUT_MS);
      expect(sandbox.kill).not.toHaveBeenCalled();
    });
  });
});
