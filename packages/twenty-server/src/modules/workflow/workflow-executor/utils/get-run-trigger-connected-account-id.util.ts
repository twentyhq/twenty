import { type WorkflowRunWorkspaceEntity } from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

export const getRunTriggerConnectedAccountId = (
  workflowRun: Pick<WorkflowRunWorkspaceEntity, 'state'>,
): string | null => {
  const trigger = workflowRun.state?.flow?.trigger;

  return trigger?.type === WorkflowTriggerType.APP_EVENT
    ? (trigger.settings.connectedAccountId ?? null)
    : null;
};
