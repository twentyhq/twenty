import * as Sentry from '@sentry/node';

import { createRecordQueryTimer } from 'src/engine/api/common/common-query-runners/utils/create-record-query-timer.util';
import { CommonQueryNames } from 'src/engine/api/common/types/common-query-args.type';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { type ApiType } from 'src/engine/core-modules/usage/types/api-type.type';
import { toTwentyOrmException } from 'src/engine/twenty-orm/utils/to-twenty-orm-exception.util';
import { computeWorkspaceQueryExecutorException } from 'src/engine/workspace-query-executor/error-handling/compute-workspace-query-executor-exception.util';

jest.mock('@sentry/node', () => ({
  getActiveSpan: jest.fn(),
  startSpan: jest.fn(),
}));

describe('createRecordQueryTimer', () => {
  const recordHistogram = jest.fn();
  const createRecordingSpan = () => {
    const span = jest
      .requireActual<typeof Sentry>('@sentry/node')
      .startInactiveSpan({ name: 'test request' });

    jest.spyOn(span, 'isRecording').mockReturnValue(true);

    return span;
  };
  const statementTimeout = Object.assign(
    new Error('canceling statement due to statement timeout'),
    { code: '57014' },
  );
  const clientTimeout = computeWorkspaceQueryExecutorException(
    new Error('Query read timeout'),
  );

  const createTimer = (apiType: ApiType | undefined) =>
    createRecordQueryTimer({
      metricsService: { recordHistogram },
      operation: CommonQueryNames.FIND_MANY,
      apiType,
    });

  beforeEach(() => {
    jest.resetAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('records elapsed milliseconds and the formula usage of the phase', async () => {
    jest.useFakeTimers();

    const timer = createTimer('CORE_GQL');
    const records = [{ id: 'record' }];

    await expect(
      timer({
        phase: 'page',
        kind: 'sort_query_time_filter_stored',
        run: async () => {
          jest.advanceTimersByTime(23);

          return records;
        },
      }),
    ).resolves.toBe(records);

    expect(recordHistogram).toHaveBeenCalledWith(
      expect.objectContaining({
        key: MetricsKeys.RecordQueryPhaseDurationMs,
        unit: 'ms',
        value: 23,
        attributes: {
          channel_type: 'CORE_GQL',
          actionType: 'findMany',
          phase: 'page',
          kind: 'sort_query_time_filter_stored',
          outcome: 'success',
        },
      }),
    );
    expect(Sentry.startSpan).not.toHaveBeenCalled();
  });

  it.each([
    [
      'canceled',
      computeWorkspaceQueryExecutorException(
        Object.assign(new Error('canceling statement due to user request'), {
          code: '57014',
        }),
      ),
    ],
    ['timeout', statementTimeout],
    ['timeout', computeWorkspaceQueryExecutorException(statementTimeout)],
    ['timeout', clientTimeout],
    ['timeout', toTwentyOrmException(clientTimeout)],
    ['error', new Error('database connection failed')],
  ])(
    'propagates the original %s and records its outcome',
    async (outcome, error) => {
      const timer = createTimer('CORE_GQL');

      await expect(
        timer({ phase: 'total_count', run: () => Promise.reject(error) }),
      ).rejects.toBe(error);

      expect(recordHistogram).toHaveBeenCalledWith(
        expect.objectContaining({
          attributes: {
            actionType: 'findMany',
            channel_type: 'CORE_GQL',
            phase: 'total_count',
            outcome,
          },
        }),
      );
    },
  );

  it('skips metrics and traces outside a public API request', async () => {
    const timer = createTimer(undefined);

    await expect(timer({ phase: 'execute', run: () => 0 })).resolves.toBe(0);
    expect(recordHistogram).not.toHaveBeenCalled();
    expect(Sentry.getActiveSpan).not.toHaveBeenCalled();
  });

  it('opens a child span for a sampled request', async () => {
    const recordingSpan = createRecordingSpan();

    jest.mocked(Sentry.getActiveSpan).mockReturnValue(recordingSpan);
    jest
      .mocked(Sentry.startSpan)
      .mockImplementation((_, run) => run(recordingSpan));

    const timer = createTimer('CORE_GQL');

    await expect(
      timer({ phase: 'page', run: () => 12, kind: 'sort_stored_filter_none' }),
    ).resolves.toBe(12);

    expect(Sentry.startSpan).toHaveBeenCalledWith(
      {
        op: 'record.query',
        name: 'findMany page',
        onlyIfParent: true,
        attributes: {
          actionType: 'findMany',
          channel_type: 'CORE_GQL',
          phase: 'page',
          kind: 'sort_stored_filter_none',
        },
      },
      expect.any(Function),
    );
  });

  it.each([false, true])(
    'preserves the query if tracing fails (callback started: %s)',
    async (callbackStarted) => {
      const recordingSpan = createRecordingSpan();

      jest.mocked(Sentry.getActiveSpan).mockReturnValue(recordingSpan);
      jest.mocked(Sentry.startSpan).mockImplementation((_, run) => {
        if (callbackStarted) {
          run(recordingSpan);
        }

        throw new Error('tracing unavailable');
      });
      recordHistogram.mockImplementation(() => {
        throw new Error('metrics unavailable');
      });

      const timer = createTimer('CORE_GQL');
      const queryError = new Error('query failed');
      const run = jest.fn(() => {
        throw queryError;
      });

      await expect(timer({ phase: 'execute', run })).rejects.toBe(queryError);
      expect(run).toHaveBeenCalledTimes(1);
    },
  );
});
