import { type PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import {
  STANDARD_EVENT_METADATA_DEFINITIONS,
  type StandardEventMetadataDefinition,
} from 'src/engine/metadata-modules/event-metadata/constants/standard-event-metadata-definitions.constant';

const STANDARD_EVENT_BY_UNIVERSAL_IDENTIFIER = new Map(
  Object.values<StandardEventMetadataDefinition>(
    STANDARD_EVENT_METADATA_DEFINITIONS,
  ).map((definition) => [definition.universalIdentifier, definition]),
);

type EventTriggerRule = {
  canStartTrigger: boolean;
  isOpenToEveryApplication: boolean;
  requiredPermissionFlag: PermissionFlagType | undefined;
};

export const getEventTriggerRule = (
  eventUniversalIdentifier: string,
): EventTriggerRule => {
  const standardEvent = STANDARD_EVENT_BY_UNIVERSAL_IDENTIFIER.get(
    eventUniversalIdentifier,
  );

  return {
    canStartTrigger:
      !isDefined(standardEvent) ||
      isDefined(standardEvent.triggerPermissionFlag),
    isOpenToEveryApplication: isDefined(standardEvent),
    requiredPermissionFlag: standardEvent?.triggerPermissionFlag,
  };
};
