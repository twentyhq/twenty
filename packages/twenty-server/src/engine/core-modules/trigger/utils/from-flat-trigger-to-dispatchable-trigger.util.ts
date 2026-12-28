import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type TriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { isTriggerOfType } from 'src/engine/core-modules/trigger/utils/is-trigger-of-type.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isTriggerDatabaseEventSettingsResolved } from 'src/engine/metadata-modules/flat-trigger/utils/is-trigger-database-event-settings-resolved.util';

// Undefined for a row that cannot fire: paused, or naming an object or a field that no longer exists
export const fromFlatTriggerToDispatchableTrigger = <
  TTarget extends TriggerTarget,
>({
  flatTrigger,
  target,
}: {
  flatTrigger: Pick<
    FlatTrigger,
    | 'universalIdentifier'
    | 'applicationId'
    | 'isActive'
    | 'type'
    | 'settings'
    | 'universalSettings'
  >;
  target: TTarget;
}): DispatchableTrigger<TTarget> | undefined => {
  if (!flatTrigger.isActive) {
    return undefined;
  }

  const base = {
    universalIdentifier: flatTrigger.universalIdentifier,
    applicationId: flatTrigger.applicationId,
    target,
  };

  if (isTriggerOfType(flatTrigger, 'CRON')) {
    return { ...base, type: 'CRON', settings: flatTrigger.settings };
  }

  if (isTriggerOfType(flatTrigger, 'ONCE')) {
    return { ...base, type: 'ONCE', settings: flatTrigger.settings };
  }

  if (isTriggerOfType(flatTrigger, 'APP_EVENT')) {
    return { ...base, type: 'APP_EVENT', settings: flatTrigger.settings };
  }

  if (
    isTriggerOfType(flatTrigger, 'DATABASE_EVENT') &&
    isTriggerDatabaseEventSettingsResolved(flatTrigger.universalSettings)
  ) {
    return { ...base, type: 'DATABASE_EVENT', settings: flatTrigger.settings };
  }

  return undefined;
};
