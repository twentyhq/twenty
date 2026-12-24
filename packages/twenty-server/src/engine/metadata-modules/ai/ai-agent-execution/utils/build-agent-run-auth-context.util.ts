import { type AiRunScope } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { getAuthContextLimits } from 'src/engine/core-modules/auth/utils/get-auth-context-limits.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

// A run never exceeds its agent, its scope nor the agent's application, whoever calls it
export const buildAgentRunAuthContext = ({
  authContext,
  agentId,
  application,
  scope,
}: {
  authContext: WorkspaceAuthContext;
  agentId: string | undefined;
  application: FlatApplication;
  scope?: AiRunScope | null;
}): WorkspaceAuthContext => {
  switch (authContext.type) {
    case 'user':
    case 'apiKey':
    case 'application':
      return {
        ...authContext,
        ...(isDefined(agentId) ? { agentId } : {}),
        ...(isDefined(scope)
          ? {
              limits: [
                ...getAuthContextLimits(authContext),
                { type: 'scope', scope },
              ],
            }
          : {}),
        application,
      };
    default:
      throw new AiException(
        `An agent cannot run with a ${authContext.type} auth context`,
        AiExceptionCode.AGENT_EXECUTION_FAILED,
      );
  }
};
