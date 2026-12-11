import { type Event } from '@microsoft/microsoft-graph-types';
import { http, HttpResponse } from 'msw';

import { type MswHandler } from 'test/integration/utils/http-mock.util';

import { getMicrosoftCalendarEventStartTime } from 'src/modules/calendar/calendar-event-import-manager/drivers/microsoft-calendar/utils/get-microsoft-calendar-event-start-time.util';

export const microsoftCalendarRecurringEventInstancesHandlers = ({
  seriesMasterId,
  instances,
}: {
  seriesMasterId: string;
  instances: Event[];
}): MswHandler[] => [
  http.get(`*/me/events/${seriesMasterId}/instances`, ({ request }) => {
    const { searchParams } = new URL(request.url);
    const windowStartTime = Date.parse(searchParams.get('startDateTime') ?? '');
    const windowEndTime = Date.parse(searchParams.get('endDateTime') ?? '');

    const instancesInWindow = instances
      .map((instance) => ({
        instance,
        startTime: getMicrosoftCalendarEventStartTime(instance) ?? NaN,
      }))
      .filter(
        ({ startTime }) =>
          startTime >= windowStartTime && startTime < windowEndTime,
      )
      .sort((first, second) => first.startTime - second.startTime);

    return HttpResponse.json({
      value: instancesInWindow.map(({ instance: { id, start } }) => ({
        id,
        start,
      })),
    });
  }),
  ...instances.map((instance) =>
    http.get(`*/me/calendar/events/${instance.id}`, () =>
      HttpResponse.json(instance),
    ),
  ),
];
