import { STANDARD_EVENT_METADATA_DEFINITIONS } from 'src/engine/metadata-modules/event-metadata/constants/standard-event-metadata-definitions.constant';
import { STANDARD_TRIGGER_EVENT_NAME_BY_TRACK_EVENT_NAME } from 'src/engine/metadata-modules/event-metadata/constants/standard-trigger-event-name-by-track-event-name.constant';

const STANDARD_TRIGGER_EVENT_UNIVERSAL_IDENTIFIERS: ReadonlySet<string> =
  new Set(
    Object.values(STANDARD_TRIGGER_EVENT_NAME_BY_TRACK_EVENT_NAME).map(
      (eventName) =>
        STANDARD_EVENT_METADATA_DEFINITIONS[eventName].universalIdentifier,
    ),
  );

export const isStandardTriggerEvent = (
  eventUniversalIdentifier: string,
): boolean =>
  STANDARD_TRIGGER_EVENT_UNIVERSAL_IDENTIFIERS.has(eventUniversalIdentifier);
