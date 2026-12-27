import { type ObjectRecordEvent } from 'twenty-shared/database-events';

import {
  type DispatchableDatabaseEventTrigger,
  type DispatchableTrigger,
} from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type TriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { getRecordEventToMatch } from 'src/engine/core-modules/trigger/utils/get-record-event-to-match.util';
import { isLegacyDatabaseEventTriggerSettings } from 'src/engine/core-modules/trigger/utils/is-legacy-database-event-trigger-settings.util';
import { isTriggerListeningToRecordEvent } from 'src/engine/core-modules/trigger/utils/is-trigger-listening-to-record-event.util';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { isDatabaseEventTriggerListeningToEvent } from 'src/engine/workspace-event-emitter/utils/is-database-event-trigger-listening-to-event.util';

export const isDispatchableTriggerListeningToRecordEvent = <
  TTarget extends TriggerTarget,
>(
  trigger: DispatchableTrigger<TTarget>,
  workspaceEventBatch: Pick<
    WorkspaceEventBatch<ObjectRecordEvent>,
    'name' | 'objectMetadata'
  >,
): trigger is DispatchableDatabaseEventTrigger<TTarget> => {
  if (trigger.type !== 'DATABASE_EVENT') {
    return false;
  }

  const { type, settings } = trigger;

  // TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence. Legacy settings name the event they listen to
  if (isLegacyDatabaseEventTriggerSettings(settings)) {
    return isDatabaseEventTriggerListeningToEvent({
      triggerEventName: settings.eventName,
      eventName: workspaceEventBatch.name,
    });
  }

  return isTriggerListeningToRecordEvent(
    { type, settings },
    getRecordEventToMatch(workspaceEventBatch),
  );
};
