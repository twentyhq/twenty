import { isDefined } from 'twenty-shared/utils';

import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type LogicFunctionTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { fromFlatTriggerToDispatchableTrigger } from 'src/engine/core-modules/trigger/utils/from-flat-trigger-to-dispatchable-trigger.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

export const findDispatchableLogicFunctionTriggers = ({
  flatTriggerMaps,
  flatLogicFunctionMaps,
}: {
  flatTriggerMaps: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        Parameters<
          typeof fromFlatTriggerToDispatchableTrigger
        >[0]['flatTrigger'] &
          Pick<FlatTrigger, 'logicFunctionId'>
      >
    >;
  };
  flatLogicFunctionMaps: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        Pick<
          FlatLogicFunction,
          'id' | 'universalIdentifier' | 'retryLimit' | 'deletedAt'
        >
      >
    >;
  };
}): DispatchableTrigger<LogicFunctionTriggerTarget>[] => {
  const flatLogicFunctionById = new Map(
    Object.values(flatLogicFunctionMaps.byUniversalIdentifier)
      .filter(isDefined)
      .map((flatLogicFunction) => [flatLogicFunction.id, flatLogicFunction]),
  );

  return Object.values(flatTriggerMaps.byUniversalIdentifier)
    .filter(isDefined)
    .flatMap((flatTrigger) => {
      const flatLogicFunction = isDefined(flatTrigger.logicFunctionId)
        ? flatLogicFunctionById.get(flatTrigger.logicFunctionId)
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
};
