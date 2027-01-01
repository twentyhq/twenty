import { TRACK_EVENT_DEFINITIONS } from 'src/engine/core-modules/event-logs/emit/constants/track-event-definitions.constant';
import { type TrackEventName } from 'src/engine/core-modules/event-logs/emit/events.type';

export const findTrackEventNameByLogName = (
  logName: string,
): TrackEventName | undefined =>
  (Object.keys(TRACK_EVENT_DEFINITIONS) as TrackEventName[]).find(
    (eventName) => TRACK_EVENT_DEFINITIONS[eventName].logName === logName,
  );
