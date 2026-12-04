import { beforeEach, describe, expect, it, vi } from 'vitest';

const { enqueueJobsMock } = vi.hoisted(() => ({ enqueueJobsMock: vi.fn() }));

vi.mock('twenty-sdk/logic-function', () => ({
  enqueueJobs: enqueueJobsMock,
}));

import { BACKFILL_POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

import requestBackfill from '../request-backfill';

const handler = requestBackfill.config.handler as () => Promise<{
  enqueued: boolean;
}>;

describe('request-backfill', () => {
  beforeEach(() => {
    enqueueJobsMock.mockReset();
    enqueueJobsMock.mockResolvedValue({ enqueued: true });
  });

  it('should be a valid logic function', () => {
    expect(requestBackfill.success).toBe(true);
  });

  it('should only be reachable by a signed-in caller', () => {
    expect(requestBackfill.config.httpRouteTriggerSettings).toEqual({
      path: '/last-contact/backfill',
      httpMethod: 'POST',
      isAuthRequired: true,
    });
  });

  it('should queue the backfill under one job id, so asking twice runs it once', async () => {
    await expect(handler()).resolves.toEqual({ enqueued: true });

    expect(enqueueJobsMock).toHaveBeenCalledTimes(1);
    expect(enqueueJobsMock).toHaveBeenCalledWith({
      logicFunctionUniversalIdentifier:
        BACKFILL_POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs: [{ payload: {}, jobId: 'last-contact-backfill' }],
    });
  });
});
