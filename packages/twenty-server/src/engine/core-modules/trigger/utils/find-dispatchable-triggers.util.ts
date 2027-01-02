import {
  type TriggerSettings,
  type UniversalTriggerSettings,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import {
  type DispatchableTrigger,
  type DispatchableTriggerType,
} from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type TriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { type FlatTriggerMaps } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-maps.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';
import { isTriggerDatabaseEventSettingsResolved } from 'src/engine/metadata-modules/flat-trigger/utils/is-trigger-database-event-settings-resolved.util';

type DispatchableFlatTrigger = FlatTrigger &
  {
    [TType in DispatchableTriggerType]: {
      type: TType;
      settings: TriggerSettings<TType>;
      universalSettings: UniversalTriggerSettings<TType>;
    };
  }[DispatchableTriggerType];

// A paused row, or one naming an object or a field that no longer exists, cannot fire
const isFlatTriggerDispatchable = (
  flatTrigger: FlatTrigger,
): flatTrigger is DispatchableFlatTrigger =>
  flatTrigger.isActive &&
  flatTrigger.type !== 'ROUTE' &&
  (!isFlatTriggerOfType(flatTrigger, 'DATABASE_EVENT') ||
    isTriggerDatabaseEventSettingsResolved(flatTrigger.universalSettings));

export const findDispatchableTriggers = <TTarget extends TriggerTarget>({
  flatTriggerMaps,
  findTarget,
}: {
  flatTriggerMaps: Pick<FlatTriggerMaps, 'byUniversalIdentifier'>;
  findTarget: (flatTrigger: FlatTrigger) => TTarget | undefined;
}): DispatchableTrigger<TTarget>[] =>
  Object.values(flatTriggerMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter(isFlatTriggerDispatchable)
    .flatMap((flatTrigger) => {
      const target = findTarget(flatTrigger);

      if (!isDefined(target)) {
        return [];
      }

      const { universalIdentifier, applicationId, type, settings } =
        flatTrigger;

      return [
        {
          universalIdentifier,
          applicationId,
          type,
          settings,
          target,
        } as DispatchableTrigger<TTarget>,
      ];
    });
