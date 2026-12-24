import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import firefliesDailyHealerLogicFunction from 'src/logic-functions/fireflies-daily-healer';
import { LOGIC_FUNCTION_EXECUTION_CONTEXT } from 'src/logic-functions/__tests__/logic-function-execution-context.test-support';

const fetchMock = vi.fn();
const enqueueJobsMock = vi.hoisted(() => vi.fn());

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {},
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  enqueueJobs: enqueueJobsMock,
}));

describe('firefliesDailyHealerLogicFunction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('FIREFLIES_API_KEY', 'fireflies-api-key');
    fetchMock.mockImplementation(
      async () => new Response('invalid request', { status: 400 }),
    );
    enqueueJobsMock.mockResolvedValue({ enqueued: true });
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('is configured as the daily healing trigger', () => {
    expect(firefliesDailyHealerLogicFunction.config).toEqual(
      expect.objectContaining({
        name: 'fireflies-daily-healer',
        timeoutSeconds: 900,
        cronTriggerSettings: {
          pattern: '0 3 * * *',
        },
      }),
    );
  });

  it('lists a fixed seven-day healing window', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ data: { transcripts: [] } }), {
        status: 200,
      }),
    );

    const result = await firefliesDailyHealerLogicFunction.config.handler(
      {},
      LOGIC_FUNCTION_EXECUTION_CONTEXT,
    );

    const [, request] = fetchMock.mock.calls[0];
    const { variables } = JSON.parse(String((request as RequestInit).body)) as {
      variables: { fromDate: string; toDate: string; skip: number };
    };

    expect(Date.parse(variables.toDate) - Date.parse(variables.fromDate)).toBe(
      7 * 24 * 60 * 60 * 1_000,
    );
    expect(variables.skip).toBe(0);
    expect(console.log).toHaveBeenCalledWith(
      '[fireflies] Daily healing discovery finished',
      result,
    );
  });
});
