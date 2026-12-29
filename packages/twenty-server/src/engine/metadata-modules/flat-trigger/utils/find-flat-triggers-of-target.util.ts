import { isDefined } from 'twenty-shared/utils';

import { type FlatTriggerMaps } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-maps.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';

export const findFlatTriggersOfTarget = ({
  flatTriggerMaps,
  targetUniversalForeignKey,
  targetUniversalIdentifier,
}: {
  flatTriggerMaps: Pick<FlatTriggerMaps, 'byUniversalIdentifier'>;
  targetUniversalForeignKey:
    | 'logicFunctionUniversalIdentifier'
    | 'agentUniversalIdentifier'
    | 'workflowUniversalIdentifier';
  targetUniversalIdentifier: string;
}): FlatTrigger[] =>
  Object.values(flatTriggerMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter(
      (flatTrigger) =>
        flatTrigger[targetUniversalForeignKey] === targetUniversalIdentifier,
    );
