import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { isStandardTriggerEvent } from 'src/engine/metadata-modules/event-metadata/utils/is-standard-trigger-event.util';

export const canEventStartTrigger = ({
  universalIdentifier,
  applicationUniversalIdentifier,
}: {
  universalIdentifier: string;
  applicationUniversalIdentifier: string;
}): boolean =>
  applicationUniversalIdentifier !==
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER ||
  isStandardTriggerEvent(universalIdentifier);
