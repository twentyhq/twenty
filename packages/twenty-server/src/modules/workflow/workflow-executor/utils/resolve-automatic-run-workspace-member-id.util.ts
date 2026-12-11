import { isString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { type WorkflowRunWorkspaceEntity } from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

// The member behind the trigger when it names one, else the workflow's creator
export const resolveAutomaticRunWorkspaceMemberId = ({
  workflowRun,
  workflow,
  flatWorkspaceMemberMaps,
}: {
  workflowRun: Pick<WorkflowRunWorkspaceEntity, 'state'>;
  workflow: Pick<FlatWorkflow, 'createdByUserWorkspaceId'>;
  flatWorkspaceMemberMaps: Pick<
    FlatWorkspaceMemberMaps,
    'byId' | 'idByUserWorkspaceId'
  >;
}): string | null => {
  const triggerPayload = workflowRun.state?.stepInfos?.trigger?.result;
  const triggerWorkspaceMemberId =
    workflowRun.state?.flow?.trigger?.type ===
      WorkflowTriggerType.DATABASE_EVENT && isPlainObject(triggerPayload)
      ? triggerPayload.workspaceMemberId
      : undefined;

  if (
    isString(triggerWorkspaceMemberId) &&
    isDefined(flatWorkspaceMemberMaps.byId[triggerWorkspaceMemberId])
  ) {
    return triggerWorkspaceMemberId;
  }

  return isDefined(workflow.createdByUserWorkspaceId)
    ? (flatWorkspaceMemberMaps.idByUserWorkspaceId[
        workflow.createdByUserWorkspaceId
      ] ?? null)
    : null;
};
