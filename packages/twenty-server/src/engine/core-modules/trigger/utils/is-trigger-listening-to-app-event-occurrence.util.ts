import {
  type TriggerSettings,
  type TriggerType,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';

export type AppEventOccurrenceToMatch = {
  eventUniversalIdentifier: string;
  emittingApplicationId: string;
  // Set when the event's schema ties the occurrence to a connection of the emitting application
  connectedAccountId: string | undefined;
};

export const isTriggerListeningToAppEventOccurrence = ({
  trigger,
  occurrence: {
    eventUniversalIdentifier,
    emittingApplicationId,
    connectedAccountId,
  },
  canListenToOtherApplications,
}: {
  trigger: {
    type: TriggerType;
    settings: TriggerSettings;
    applicationId: string;
  };
  occurrence: AppEventOccurrenceToMatch;
  canListenToOtherApplications: boolean;
}): boolean => {
  if (!isFlatTriggerOfType(trigger, 'APP_EVENT')) {
    return false;
  }

  const {
    eventUniversalIdentifier: listenedEventUniversalIdentifier,
    connectedAccountId: listenedConnectedAccountId,
  } = trigger.settings;
  const isOwnedByEmitter = trigger.applicationId === emittingApplicationId;

  if (
    listenedEventUniversalIdentifier !== eventUniversalIdentifier ||
    (!canListenToOtherApplications && !isOwnedByEmitter)
  ) {
    return false;
  }

  if (!isDefined(connectedAccountId)) {
    return true;
  }

  // What happens on a connection only reaches the triggers naming it, and the emitter's own that name none
  if (isDefined(listenedConnectedAccountId)) {
    return listenedConnectedAccountId === connectedAccountId;
  }

  return isOwnedByEmitter;
};
