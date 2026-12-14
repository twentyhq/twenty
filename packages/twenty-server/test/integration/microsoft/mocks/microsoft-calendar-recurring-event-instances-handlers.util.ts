import { type Event } from '@microsoft/microsoft-graph-types';
import { http, HttpResponse } from 'msw';
import { isDefined } from 'twenty-shared/utils';

import { type MswHandler } from 'test/integration/utils/http-mock.util';

const withPreferredBody = (event: Event, request: Request): Event =>
  !isDefined(event.body) ||
  request.headers.get('Prefer') === 'outlook.body-content-type="text"'
    ? event
    : {
        ...event,
        body: {
          contentType: 'html',
          content: `<html><body>${event.body.content}</body></html>`,
        },
      };

export const microsoftCalendarRecurringEventInstancesHandlers = ({
  seriesMasterId,
  instances,
  pageSize = instances.length,
  onSingleEventFetch,
}: {
  seriesMasterId: string;
  instances: Event[];
  pageSize?: number;
  onSingleEventFetch?: (eventId: string) => void;
}): MswHandler[] => [
  http.get(`*/me/events/${seriesMasterId}/instances`, ({ request }) => {
    const { href, searchParams } = new URL(request.url);
    const skip = Number(searchParams.get('$skip') ?? 0);
    const isIdAndStartOnly = searchParams.has('$select');
    const windowStartTime = Date.parse(searchParams.get('startDateTime') ?? '');
    const windowEndTime = Date.parse(searchParams.get('endDateTime') ?? '');

    const instancesInWindow = instances
      .map((instance) => ({
        instance,
        startTime: Date.parse(`${instance.start?.dateTime}Z`),
      }))
      .filter(
        ({ startTime }) =>
          startTime >= windowStartTime && startTime < windowEndTime,
      )
      .sort((first, second) => first.startTime - second.startTime);

    const nextPageUrl = new URL(href);

    nextPageUrl.searchParams.set('$skip', String(skip + pageSize));

    return HttpResponse.json({
      value: instancesInWindow
        .slice(skip, skip + pageSize)
        .map(({ instance }) =>
          isIdAndStartOnly
            ? { id: instance.id, start: instance.start }
            : withPreferredBody(instance, request),
        ),
      ...(skip + pageSize < instancesInWindow.length && {
        '@odata.nextLink': nextPageUrl.toString(),
      }),
    });
  }),
  ...instances.map((instance) =>
    http.get(`*/me/calendar/events/${instance.id}`, ({ request }) => {
      onSingleEventFetch?.(instance.id ?? '');

      return HttpResponse.json(withPreferredBody(instance, request));
    }),
  ),
];
