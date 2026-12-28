import {
  type DispatchableDatabaseEventTrigger,
  type DispatchableTrigger,
} from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type TriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { isDatabaseEventTriggerListeningToEvent } from 'src/engine/workspace-event-emitter/utils/is-database-event-trigger-listening-to-event.util';

export const isTriggerListeningToRecordEvent = <TTarget extends TriggerTarget>(
  trigger: DispatchableTrigger<TTarget>,
  eventName: string,
): trigger is DispatchableDatabaseEventTrigger<TTarget> =>
  trigger.type === 'DATABASE_EVENT' &&
  isDatabaseEventTriggerListeningToEvent({
    triggerEventName: trigger.settings.eventName,
    eventName,
  });
