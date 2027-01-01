import { type TRACK_EVENT_DEFINITIONS } from 'src/engine/core-modules/event-logs/emit/constants/track-event-definitions.constant';
import { type EventSchemaProperties } from 'src/engine/core-modules/event-logs/emit/types/event-schema-properties.type';

export type TrackEventName = keyof typeof TRACK_EVENT_DEFINITIONS;

export type TrackEventProperties<TEvent extends TrackEventName> =
  EventSchemaProperties<(typeof TRACK_EVENT_DEFINITIONS)[TEvent]['schema']>;
