import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type ResolvedAgentRunPersona } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';
import { buildAgentRunAuthContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-auth-context.util';

export const resolveAgentRunAuthContext = ({
  persona,
  authContext,
}: {
  persona: ResolvedAgentRunPersona;
  authContext: WorkspaceAuthContext | undefined;
}): WorkspaceAuthContext | undefined => {
  // the assistant acts as the member it answers
  if (persona.type === 'assistant') {
    return authContext;
  }

  return isDefined(authContext) &&
    isDefined(persona.permissions.explicitObjectGrants)
    ? buildAgentRunAuthContext({
        authContext,
        agentId: persona.agentId ?? undefined,
        scope: persona.permissions.scope,
        application: persona.application,
      })
    : undefined;
};
