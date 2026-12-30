import { type STANDARD_TRIGGER_EVENT_NAME_BY_TRACK_EVENT_NAME } from 'src/engine/metadata-modules/event-metadata/constants/standard-trigger-event-name-by-track-event-name.constant';

export type StandardTriggerTrackEventName =
  keyof typeof STANDARD_TRIGGER_EVENT_NAME_BY_TRACK_EVENT_NAME;
