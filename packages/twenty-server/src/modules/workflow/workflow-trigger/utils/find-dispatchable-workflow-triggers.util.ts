import { isDefined } from 'twenty-shared/utils';

import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type WorkflowTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { fromFlatTriggerToDispatchableTrigger } from 'src/engine/core-modules/trigger/utils/from-flat-trigger-to-dispatchable-trigger.util';
import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { type FlatWorkflowVersionMaps } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version-maps.type';
import { type FlatWorkflowMaps } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow-maps.type';

export const findDispatchableWorkflowTriggers = ({
  flatTriggerMaps,
  flatWorkflowMaps,
  flatWorkflowVersionMaps,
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
          | 'targetSettings'
        >
      >
    >;
  };
  flatWorkflowMaps: FlatWorkflowMaps;
  flatWorkflowVersionMaps: FlatWorkflowVersionMaps;
}): DispatchableTrigger<WorkflowTriggerTarget>[] =>
  Object.values(flatTriggerMaps.byUniversalIdentifier)
    .filter(isDefined)
    .flatMap((flatTrigger) => {
      const { workflowId, targetSettings } = flatTrigger;
      const flatWorkflow = isDefined(workflowId)
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: workflowId,
            flatEntityMaps: flatWorkflowMaps,
          })
        : undefined;
      const flatWorkflowVersion =
        isDefined(targetSettings) &&
        'workflowVersionUniversalIdentifier' in targetSettings
          ? findFlatEntityByUniversalIdentifier({
              flatEntityMaps: flatWorkflowVersionMaps,
              universalIdentifier:
                targetSettings.workflowVersionUniversalIdentifier,
            })
          : undefined;

      // The row's conditions were written for one version, so it starts no other one
      if (
        !isDefined(flatWorkflow) ||
        flatWorkflowVersion?.coreWorkflowId !== flatWorkflow.id ||
        flatWorkflowVersion.status !== WorkflowVersionStatus.ACTIVE
      ) {
        return [];
      }

      return (
        fromFlatTriggerToDispatchableTrigger({
          flatTrigger,
          target: {
            type: 'WORKFLOW' as const,
            workflowId: flatWorkflow.id,
            coreWorkflowVersionId: flatWorkflowVersion.id,
          },
        }) ?? []
      );
    });
