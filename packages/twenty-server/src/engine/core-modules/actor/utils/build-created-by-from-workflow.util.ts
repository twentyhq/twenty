import { isNonEmptyString } from '@sniptt/guards';
import { type ActorMetadata, FieldActorSource } from 'twenty-shared/types';

import { type ActingWorkflow } from 'src/engine/core-modules/auth/types/acting-workflow.type';

const DEFAULT_WORKFLOW_ACTOR_NAME = 'Workflow';

export const buildCreatedByFromWorkflow = ({
  workflow,
  applicationId,
}: {
  workflow: ActingWorkflow;
  applicationId: string;
}): ActorMetadata => {
  const trimmedWorkflowName = workflow.name?.trim();

  return {
    source: FieldActorSource.WORKFLOW,
    name: isNonEmptyString(trimmedWorkflowName)
      ? trimmedWorkflowName
      : DEFAULT_WORKFLOW_ACTOR_NAME,
    workspaceMemberId: null,
    context: { workflowId: workflow.id, applicationId },
  };
};
