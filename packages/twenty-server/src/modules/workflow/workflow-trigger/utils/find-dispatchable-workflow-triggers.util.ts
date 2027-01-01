import { isDefined } from 'twenty-shared/utils';

import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type WorkflowTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { fromFlatTriggerToDispatchableTrigger } from 'src/engine/core-modules/trigger/utils/from-flat-trigger-to-dispatchable-trigger.util';
import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { type CoreWorkflowVersionsByCoreWorkflowId } from 'src/engine/metadata-modules/flat-workflow-version/types/core-workflow-versions-by-core-workflow-id.type';
import { type FlatWorkflowMaps } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow-maps.type';

export const findDispatchableWorkflowTriggers = ({
  flatTriggerMaps,
  flatWorkflowMaps,
  coreWorkflowVersionsByCoreWorkflowId,
}: {
  flatTriggerMaps: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        Pick<
          FlatTrigger,
          | 'universalIdentifier'
          | 'applicationId'
          | 'isActive'
          | 'type'
          | 'settings'
          | 'universalSettings'
          | 'workflowId'
        >
      >
    >;
  };
  flatWorkflowMaps: FlatWorkflowMaps;
  coreWorkflowVersionsByCoreWorkflowId: CoreWorkflowVersionsByCoreWorkflowId;
}): DispatchableTrigger<WorkflowTriggerTarget>[] =>
  Object.values(flatTriggerMaps.byUniversalIdentifier)
    .filter(isDefined)
    .flatMap((flatTrigger) => {
      const { workflowId } = flatTrigger;

      if (!isDefined(workflowId)) {
        return [];
      }

      const flatWorkflow = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: workflowId,
        flatEntityMaps: flatWorkflowMaps,
      });
      const activeFlatWorkflowVersion = coreWorkflowVersionsByCoreWorkflowId[
        workflowId
      ]?.flatWorkflowVersionsInCreationOrder.find(
        ({ status }) => status === WorkflowVersionStatus.ACTIVE,
      );

      if (!isDefined(flatWorkflow) || !isDefined(activeFlatWorkflowVersion)) {
        return [];
      }

      return (
        fromFlatTriggerToDispatchableTrigger({
          flatTrigger,
          target: {
            type: 'WORKFLOW' as const,
            workflowId: flatWorkflow.id,
            coreWorkflowVersionId: activeFlatWorkflowVersion.id,
          },
        }) ?? []
      );
    });
