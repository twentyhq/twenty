import { type ObjectRecordEvent } from 'twenty-shared/database-events';

import { collectLogicFunctionTriggers } from 'src/engine/core-modules/logic-function/logic-function-trigger/utils/collect-logic-function-triggers.util';
import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type LegacyTriggerTargetType } from 'src/engine/core-modules/trigger/types/legacy-trigger-target-type.type';
import { isDispatchableTriggerListeningToRecordEvent } from 'src/engine/core-modules/trigger/utils/is-dispatchable-trigger-listening-to-record-event.util';
import { collectAgentTriggers } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/collect-agent-triggers.util';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { parseEventNameOrThrow } from 'src/engine/workspace-event-emitter/utils/parse-event-name';
import { collectWorkflowTriggers } from 'src/modules/workflow/workflow-trigger/utils/collect-workflow-triggers.util';

type LegacyWorkflowTriggerStores = Parameters<
  typeof collectWorkflowTriggers
>[0];

// TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence
export const findLegacyTriggerTargetTypesListeningToRecordEvent = ({
  targetTypes,
  flatLogicFunctionMaps,
  flatAgentMaps,
  workflowAutomatedTriggerMaps,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  workspaceEventBatch,
}: LegacyWorkflowTriggerStores & {
  targetTypes: LegacyTriggerTargetType[];
  flatLogicFunctionMaps: Parameters<typeof collectLogicFunctionTriggers>[0];
  flatAgentMaps: Parameters<typeof collectAgentTriggers>[0];
  workspaceEventBatch: Pick<
    WorkspaceEventBatch<ObjectRecordEvent>,
    'name' | 'objectMetadata'
  >;
}): LegacyTriggerTargetType[] => {
  // Emitters of 2.76 only gave upserts to agents and workflows
  const isUpsert =
    parseEventNameOrThrow(workspaceEventBatch.name).action === 'upserted';
  const collectLegacyTriggers: Record<
    LegacyTriggerTargetType,
    () => DispatchableTrigger[]
  > = {
    LOGIC_FUNCTION: () =>
      isUpsert ? [] : collectLogicFunctionTriggers(flatLogicFunctionMaps),
    AGENT: () => collectAgentTriggers(flatAgentMaps),
    WORKFLOW: () =>
      collectWorkflowTriggers({
        workflowAutomatedTriggerMaps,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      }),
  };

  return targetTypes.filter((targetType) =>
    collectLegacyTriggers[targetType]().some((legacyTrigger) =>
      isDispatchableTriggerListeningToRecordEvent({
        trigger: legacyTrigger,
        workspaceEventBatch,
      }),
    ),
  );
};
