import {
  type TrackEventName,
  type TrackEventProperties,
} from 'src/engine/core-modules/event-logs/emit/events.type';
import { type EventContextFields } from 'src/engine/core-modules/event-logs/types/workspace-event-envelope.type';

export type WorkspaceEventOccurrence<TEvent extends TrackEventName> = {
  contextFields: EventContextFields;
  properties: TrackEventProperties<TEvent>;
  occurredAt: Date;
};
