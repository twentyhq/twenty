import { type Event } from '@microsoft/microsoft-graph-types';
import { http, HttpResponse } from 'msw';

import { type MswHandler } from 'test/integration/utils/http-mock.util';

export const microsoftCalendarRecurringEventInstancesHandlers = ({
  seriesMasterId,
  instances,
}: {
  seriesMasterId: string;
  instances: Event[];
}): MswHandler[] => [
  http.get(`*/me/events/${seriesMasterId}/instances`, () =>
    HttpResponse.json({
      value: instances.map(({ id, start }) => ({ id, start })),
    }),
  ),
  ...instances.map((instance) =>
    http.get(`*/me/calendar/events/${instance.id}`, () =>
      HttpResponse.json(instance),
    ),
  ),
];
