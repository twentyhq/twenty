import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resolveWithinTimeout } from 'src/logic-functions/utils/resolve-within-timeout.util';

describe('resolveWithinTimeout', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolves with the promise when it settles in time', async () => {
    await expect(
      resolveWithinTimeout({
        promise: Promise.resolve('planned'),
        timeoutMs: 1000,
        timeoutValue: 'timed out',
      }),
    ).resolves.toBe('planned');
  });

  it('resolves with the timeout value when the promise takes too long', async () => {
    const result = resolveWithinTimeout({
      promise: new Promise<string>(() => {}),
      timeoutMs: 1000,
      timeoutValue: 'timed out',
    });

    await vi.advanceTimersByTimeAsync(1000);

    await expect(result).resolves.toBe('timed out');
  });
});
