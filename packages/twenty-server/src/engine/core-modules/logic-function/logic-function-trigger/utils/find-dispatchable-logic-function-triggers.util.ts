import { isDefined } from 'twenty-shared/utils';

import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type LogicFunctionTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { fromFlatTriggerToDispatchableTrigger } from 'src/engine/core-modules/trigger/utils/from-flat-trigger-to-dispatchable-trigger.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatTriggerMaps } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-maps.type';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

export const findDispatchableLogicFunctionTriggers = ({
  flatTriggerMaps,
  flatLogicFunctionMaps,
}: {
  flatTriggerMaps: Pick<FlatTriggerMaps, 'byUniversalIdentifier'>;
  flatLogicFunctionMaps: FlatEntityMaps<FlatLogicFunction>;
}): DispatchableTrigger<LogicFunctionTriggerTarget>[] =>
  Object.values(flatTriggerMaps.byUniversalIdentifier)
    .filter(isDefined)
    .flatMap((flatTrigger) => {
      const flatLogicFunction = isDefined(flatTrigger.logicFunctionId)
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: flatTrigger.logicFunctionId,
            flatEntityMaps: flatLogicFunctionMaps,
          })
        : undefined;

      if (
        !isDefined(flatLogicFunction) ||
        isDefined(flatLogicFunction.deletedAt)
      ) {
        return [];
      }

      return (
        fromFlatTriggerToDispatchableTrigger({
          flatTrigger,
          target: {
            type: 'LOGIC_FUNCTION' as const,
            logicFunctionId: flatLogicFunction.id,
            logicFunctionUniversalIdentifier:
              flatLogicFunction.universalIdentifier,
            retryLimit: flatLogicFunction.retryLimit,
          },
        }) ?? []
      );
    });
