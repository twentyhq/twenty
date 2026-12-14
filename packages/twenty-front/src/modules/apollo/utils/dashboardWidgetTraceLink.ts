import { ApolloLink } from '@apollo/client';
import { getActiveSpan, startSpanManual } from '@sentry/react';
import { finalize, Observable, tap } from 'rxjs';
import { isDefined } from 'twenty-shared/utils';

export const dashboardWidgetTraceLink = new ApolloLink((operation, forward) => {
  const { getDashboardWidgetAttributes } = operation.getContext();

  if (
    !isDefined(getDashboardWidgetAttributes) ||
    !getActiveSpan()?.isRecording()
  ) {
    return forward(operation);
  }

  let attributes: Record<string, string | number | boolean | undefined>;

  try {
    attributes = getDashboardWidgetAttributes();
  } catch {
    return forward(operation);
  }

  const { limit } = operation.variables;

  return new Observable((observer) =>
    startSpanManual(
      {
        name: 'Dashboard widget query',
        op: 'dashboard.query',
        onlyIfParent: true,
        attributes: {
          ...attributes,
          ...(typeof limit === 'number' && { 'widget.request_limit': limit }),
        },
      },
      (span) =>
        forward(operation)
          .pipe(
            tap({
              next: (result) => {
                if ('errors' in result && result.errors?.length) {
                  span.setStatus({ code: 2 });
                }
              },
              error: () => span.setStatus({ code: 2 }),
            }),
            finalize(() => span.end()),
          )
          .subscribe(observer),
    ),
  );
});
