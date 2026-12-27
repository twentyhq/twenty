import {
  type TriggerSettings,
  type TriggerType,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

export type AppEventOccurrenceToMatch = {
  eventUniversalIdentifier: string;
  emittingApplicationId: string;
  // Set when the event's schema ties the occurrence to a connection of the emitting application
  connectedAccountId: string | undefined;
};

export const isTriggerListeningToAppEventOccurrence = <
  TTrigger extends {
    type: TriggerType;
    settings: TriggerSettings;
    applicationId: string;
  },
>(
  trigger: TTrigger,
  {
    eventUniversalIdentifier,
    emittingApplicationId,
    connectedAccountId,
  }: AppEventOccurrenceToMatch,
  { canListenToOtherApplications }: { canListenToOtherApplications: boolean },
): trigger is Extract<TTrigger, { type: 'APP_EVENT' }> => {
  if (trigger.type !== 'APP_EVENT') {
    return false;
  }

  const {
    eventUniversalIdentifier: listenedEventUniversalIdentifier,
    connectedAccountId: listenedConnectedAccountId,
  } = trigger.settings as TriggerSettings<'APP_EVENT'>;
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
  return isDefined(listenedConnectedAccountId)
    ? listenedConnectedAccountId === connectedAccountId
    : isOwnedByEmitter;
};
