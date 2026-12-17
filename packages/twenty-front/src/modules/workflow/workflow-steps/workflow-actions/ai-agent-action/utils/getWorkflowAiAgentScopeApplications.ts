import { getApplicationDisplayName } from '@/applications/utils/getApplicationDisplayName';
import { isTwentyStandardApplication } from '@/applications/utils/isTwentyStandardApplication';
import { type CurrentWorkspace } from '@/auth/states/currentWorkspaceState';
import { type WorkflowAiAgentScopeApplication } from '@/workflow/workflow-steps/workflow-actions/ai-agent-action/types/WorkflowAiAgentScopeApplication';

// Unlike a role, a scope also narrows the workspace's own application, so it is listed
export const getWorkflowAiAgentScopeApplications = (
  currentWorkspace: Pick<
    CurrentWorkspace,
    'installedApplications' | 'workspaceCustomApplication'
  > | null,
): WorkflowAiAgentScopeApplication[] =>
  (currentWorkspace?.installedApplications ?? [])
    .filter((application) => !isTwentyStandardApplication(application))
    .map((application) => ({
      id: application.id,
      universalIdentifier: application.universalIdentifier,
      name: getApplicationDisplayName({ application, currentWorkspace }),
    }))
    .toSorted((applicationA, applicationB) =>
      applicationA.name.localeCompare(applicationB.name),
    );
