import { ApolloClient, ApolloLink, gql, InMemoryCache } from '@apollo/client';
import { getActiveSpan, startSpanManual } from '@sentry/react';
import { firstValueFrom, of, Subject } from 'rxjs';

import { dashboardWidgetTraceLink } from '@/apollo/utils/dashboardWidgetTraceLink';

const mockEnd = jest.fn();
const mockSetStatus = jest.fn();
const mockIsRecording = jest.fn();

jest.mock('@sentry/react', () => ({
  getActiveSpan: jest.fn(() => ({ isRecording: mockIsRecording })),
  startSpanManual: jest.fn((_options, run) =>
    run({ end: mockEnd, setStatus: mockSetStatus }),
  ),
}));

const getDashboardWidgetAttributes = jest.fn(() => ({
  'widget.type': 'RECORD_TABLE',
  'widget.view_type': 'LIST',
  'widget.configured_group_count': 17,
  'widget.query_kind': 'records',
}));

const runQuery = ({
  context,
  response = of({ data: { people: [] } }),
}: {
  context?: ApolloLink.Request['context'];
  response?: ReturnType<ApolloLink.ForwardFunction>;
}) =>
  ApolloLink.execute(
    ApolloLink.from([dashboardWidgetTraceLink, new ApolloLink(() => response)]),
    {
      query: gql`
        query People($limit: Int) {
          people(first: $limit) {
            totalCount
          }
        }
      `,
      variables: { limit: 8, filter: { privateValue: 'sensitive' } },
      context,
    },
    {
      client: new ApolloClient({
        cache: new InMemoryCache(),
        link: ApolloLink.empty(),
      }),
    },
  );

describe('dashboard widget tracing', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsRecording.mockReturnValue(true);
  });

  it('only reads widget data for sampled dashboard queries', async () => {
    await firstValueFrom(runQuery({}));
    expect(getActiveSpan).not.toHaveBeenCalled();
    mockIsRecording.mockReturnValue(false);
    await firstValueFrom(
      runQuery({ context: { getDashboardWidgetAttributes } }),
    );

    expect(getDashboardWidgetAttributes).not.toHaveBeenCalled();
    expect(startSpanManual).not.toHaveBeenCalled();
  });

  it('records the widget and page size without including the filter', async () => {
    const result = await firstValueFrom(
      runQuery({ context: { getDashboardWidgetAttributes } }),
    );

    expect(result.data).toEqual({ people: [] });
    expect(startSpanManual).toHaveBeenCalledWith(
      expect.objectContaining({
        op: 'dashboard.query',
        attributes: {
          'widget.type': 'RECORD_TABLE',
          'widget.view_type': 'LIST',
          'widget.configured_group_count': 17,
          'widget.query_kind': 'records',
          'widget.request_limit': 8,
        },
      }),
      expect.any(Function),
    );
    expect(mockEnd).toHaveBeenCalledTimes(1);
  });

  it('still returns data if the widget context is unavailable', async () => {
    getDashboardWidgetAttributes.mockImplementationOnce(() => {
      throw new Error('Widget unavailable');
    });
    const result = await firstValueFrom(
      runQuery({ context: { getDashboardWidgetAttributes } }),
    );

    expect(result.data).toEqual({ people: [] });
    expect(startSpanManual).not.toHaveBeenCalled();
  });

  it('preserves GraphQL errors and marks the span as failed', async () => {
    const errors = [{ message: 'Not available' }];
    const result = await firstValueFrom(
      runQuery({
        context: { getDashboardWidgetAttributes },
        response: of({ errors }),
      }),
    );

    expect(result).toEqual({ errors });
    expect(mockSetStatus).toHaveBeenCalledWith({ code: 2 });
    expect(mockEnd).toHaveBeenCalledTimes(1);
  });

  it('ends a cancelled request and unsubscribes from the transport', () => {
    const response = new Subject<ApolloLink.Result>();
    const subscription = runQuery({
      context: { getDashboardWidgetAttributes },
      response,
    }).subscribe();
    expect(mockEnd).not.toHaveBeenCalled();
    subscription.unsubscribe();
    expect(response.observed).toBe(false);
    expect(mockEnd).toHaveBeenCalledTimes(1);
  });

  it('marks failed requests and propagates the original error', async () => {
    const response = new Subject<ApolloLink.Result>();
    const result = firstValueFrom(
      runQuery({ context: { getDashboardWidgetAttributes }, response }),
    );
    const error = new Error('Failed to fetch');
    response.error(error);
    await expect(result).rejects.toBe(error);
    expect(mockSetStatus).toHaveBeenCalledWith({ code: 2 });
    expect(mockEnd).toHaveBeenCalledTimes(1);
  });
});
