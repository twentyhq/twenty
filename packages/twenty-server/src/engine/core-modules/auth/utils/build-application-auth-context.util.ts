import { isDefined } from 'twenty-shared/utils';

import { type ActingWorkflow } from 'src/engine/core-modules/auth/types/acting-workflow.type';
import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { type ApplicationWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

type ApplicationAuthContextInput = {
  workspace: NonNullable<RawAuthContext['workspace']>;
  application: NonNullable<RawAuthContext['application']>;
  agentId?: RawAuthContext['agentId'];
  limits?: RawAuthContext['limits'];
  actingWorkflow?: ActingWorkflow;
};

export const buildApplicationAuthContext = (
  input: ApplicationAuthContextInput,
): ApplicationWorkspaceAuthContext => {
  return {
    type: 'application',
    workspace: input.workspace,
    application: input.application,
    ...(isDefined(input.agentId) ? { agentId: input.agentId } : {}),
    ...(isDefined(input.limits) ? { limits: input.limits } : {}),
    ...(isDefined(input.actingWorkflow)
      ? { actingWorkflow: input.actingWorkflow }
      : {}),
  };
};
