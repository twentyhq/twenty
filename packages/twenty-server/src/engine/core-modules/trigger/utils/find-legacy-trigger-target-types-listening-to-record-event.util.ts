import { type ObjectRecordEvent } from 'twenty-shared/database-events';

import { collectLogicFunctionTriggers } from 'src/engine/core-modules/logic-function/logic-function-trigger/utils/collect-logic-function-triggers.util';
import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type TriggerTargetType } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { isDispatchableTriggerListeningToRecordEvent } from 'src/engine/core-modules/trigger/utils/is-dispatchable-trigger-listening-to-record-event.util';
import { collectAgentTriggers } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/collect-agent-triggers.util';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { parseEventNameOrThrow } from 'src/engine/workspace-event-emitter/utils/parse-event-name';

// TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence
export const findLegacyTriggerTargetTypesListeningToRecordEvent = ({
  flatLogicFunctionMaps,
  flatAgentMaps,
  workspaceEventBatch,
}: {
  flatLogicFunctionMaps: Parameters<typeof collectLogicFunctionTriggers>[0];
  flatAgentMaps: Parameters<typeof collectAgentTriggers>[0];
  workspaceEventBatch: Pick<
    WorkspaceEventBatch<ObjectRecordEvent>,
    'name' | 'objectMetadata'
  >;
}): TriggerTargetType[] => {
  // Emitters of 2.76 only gave upserts to agents
  const isUpsert =
    parseEventNameOrThrow(workspaceEventBatch.name).action === 'upserted';
  const legacyTriggersByTargetType: [
    TriggerTargetType,
    DispatchableTrigger[],
  ][] = [
    [
      'LOGIC_FUNCTION',
      isUpsert ? [] : collectLogicFunctionTriggers(flatLogicFunctionMaps),
    ],
    ['AGENT', collectAgentTriggers(flatAgentMaps)],
  ];

  return legacyTriggersByTargetType.flatMap(([targetType, legacyTriggers]) =>
    legacyTriggers.some((legacyTrigger) =>
      isDispatchableTriggerListeningToRecordEvent({
        trigger: legacyTrigger,
        workspaceEventBatch,
      }),
    )
      ? [targetType]
      : [],
  );
};
