import {
  type TriggerSettings,
  type UniversalTriggerSettings,
} from 'twenty-shared/application';

import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type TriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isTriggerDatabaseEventSettingsResolved } from 'src/engine/metadata-modules/flat-trigger/utils/is-trigger-database-event-settings-resolved.util';

// Undefined for a row that cannot fire: paused, or naming an object or a field that no longer exists
export const fromFlatTriggerToDispatchableTrigger = <
  TTarget extends TriggerTarget,
>({
  flatTrigger,
  target,
}: {
  flatTrigger: FlatTrigger;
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

  // The type column says which settings the row holds
  switch (flatTrigger.type) {
    case 'CRON':
      return {
        ...base,
        type: 'CRON',
        settings: flatTrigger.settings as TriggerSettings<'CRON'>,
      };
    case 'APP_EVENT':
      return {
        ...base,
        type: 'APP_EVENT',
        settings: flatTrigger.settings as TriggerSettings<'APP_EVENT'>,
      };
    case 'DATABASE_EVENT':
      return isTriggerDatabaseEventSettingsResolved(
        flatTrigger.universalSettings as UniversalTriggerSettings<'DATABASE_EVENT'>,
      )
        ? {
            ...base,
            type: 'DATABASE_EVENT',
            settings: flatTrigger.settings as TriggerSettings<'DATABASE_EVENT'>,
          }
        : undefined;
  }
};
