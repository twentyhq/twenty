import { getEventPropertyValuesErrors } from 'twenty-shared/application';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { formatDateTimeForClickHouse } from 'src/database/clickhouse/utils/format-date-time-for-clickhouse.util';
import { type EventCommonPropertiesType } from 'src/engine/core-modules/event-logs/emit/common.type';
import {
  type TrackEventName,
  type TrackEventProperties,
} from 'src/engine/core-modules/event-logs/emit/events.type';
import {
  type PageviewProperties,
  pageviewSchema,
} from 'src/engine/core-modules/event-logs/emit/events/pageview/pageview';
import { TRACK_EVENT_SCHEMAS } from 'src/engine/core-modules/event-logs/emit/constants/track-event-schemas.constant';
import { type GenericTrackEvent } from 'src/engine/core-modules/event-logs/emit/types/generic-track-event.type';

const common = (
  occurredAt: Date = new Date(),
): Record<EventCommonPropertiesType, string> => ({
  timestamp: formatDateTimeForClickHouse(occurredAt),
  version: '1',
});

export function makePageview(
  name: string,
  properties: Partial<PageviewProperties> = {},
) {
  return pageviewSchema.parse({
    type: 'page',
    name,
    ...common(),
    properties,
  });
}

export function makeTrackEvent<T extends TrackEventName>(
  event: T,
  properties: TrackEventProperties<T>,
  occurredAt?: Date,
): GenericTrackEvent<T> {
  if (!Object.prototype.hasOwnProperty.call(TRACK_EVENT_SCHEMAS, event)) {
    throw new Error(`Schema for event ${event} is not implemented`);
  }

  const errors = getEventPropertyValuesErrors({
    eventName: event,
    schema: TRACK_EVENT_SCHEMAS[event],
    values: properties,
  });

  if (isNonEmptyArray(errors)) {
    throw new Error(errors.join('. '));
  }

  return {
    type: 'track',
    event,
    properties,
    ...common(occurredAt),
  };
}
