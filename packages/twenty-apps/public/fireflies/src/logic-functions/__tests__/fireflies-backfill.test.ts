import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type RoutePayload } from 'twenty-sdk/define';

import { FIREFLIES_BACKFILL_WORKER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import firefliesBackfillLogicFunction from 'src/logic-functions/fireflies-backfill';
import { LOGIC_FUNCTION_EXECUTION_CONTEXT } from 'src/logic-functions/__tests__/logic-function-execution-context.test-support';

const enqueueJobsMock = vi.hoisted(() => vi.fn());

vi.mock('twenty-sdk/logic-function', () => ({
  enqueueJobs: enqueueJobsMock,
}));

const buildRoutePayload = (body: object | null): RoutePayload<unknown> => ({
  body,
  headers: {},
  queryStringParameters: {},
  pathParameters: {},
  isBase64Encoded: false,
  rawBody: undefined,
  requestContext: { http: { method: 'POST', path: '/' } },
  userWorkspaceId: null,
});

describe('firefliesBackfillLogicFunction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('FIREFLIES_API_KEY', 'fireflies-api-key');
    enqueueJobsMock.mockResolvedValue({ enqueued: true });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is configured as an authenticated backfill route', () => {
    expect(firefliesBackfillLogicFunction.config).toEqual(
      expect.objectContaining({
        name: 'fireflies-backfill',
        timeoutSeconds: 900,
        httpRouteTriggerSettings: {
          path: '/fireflies/backfill',
          httpMethod: 'POST',
          isAuthRequired: true,
        },
      }),
    );
  });

  it('rejects an empty route body', async () => {
    const result = await firefliesBackfillLogicFunction.config.handler(
      buildRoutePayload(null),
      LOGIC_FUNCTION_EXECUTION_CONTEXT,
    );

    expect(result).toEqual({
      outcome: 'invalid-request',
      error: 'Fireflies backfill requires a days window between 1 and 3650',
    });
    expect(enqueueJobsMock).not.toHaveBeenCalled();
  });

  it('returns not-configured without enqueueing when the API key is missing', async () => {
    vi.stubEnv('FIREFLIES_API_KEY', '');

    const result = await firefliesBackfillLogicFunction.config.handler(
      buildRoutePayload({ days: 30 }),
      LOGIC_FUNCTION_EXECUTION_CONTEXT,
    );

    expect(result).toEqual({
      outcome: 'not-configured',
      error: expect.stringContaining('Fireflies is not configured'),
    });
    expect(enqueueJobsMock).not.toHaveBeenCalled();
  });

  it('fails when the queue refuses the worker job', async () => {
    enqueueJobsMock.mockResolvedValue({ enqueued: false });

    await expect(
      firefliesBackfillLogicFunction.config.handler(
        buildRoutePayload({ days: 30 }),
        LOGIC_FUNCTION_EXECUTION_CONTEXT,
      ),
    ).rejects.toThrow('Failed to enqueue the Fireflies backfill worker');
  });

  it('enqueues discovery instead of listing transcripts in the route', async () => {
    const result = await firefliesBackfillLogicFunction.config.handler(
      buildRoutePayload({ days: 30 }),
      LOGIC_FUNCTION_EXECUTION_CONTEXT,
    );

    expect(result).toEqual({ outcome: 'started' });
    expect(enqueueJobsMock).toHaveBeenCalledWith({
      logicFunctionUniversalIdentifier:
        FIREFLIES_BACKFILL_WORKER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs: [{ payload: { days: 30 } }],
      retryLimit: 2,
    });
  });
});
