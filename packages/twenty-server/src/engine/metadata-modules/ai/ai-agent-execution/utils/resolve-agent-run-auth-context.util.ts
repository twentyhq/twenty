import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type ResolvedAgentRunPersona } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';
import { buildAgentRunAuthContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-auth-context.util';

// What the run reads and acts with, for its tools as for the records that wake it up. Undefined when it may read nothing
export const resolveAgentRunAuthContext = ({
  persona,
  authContext,
}: {
  persona: ResolvedAgentRunPersona;
  authContext: WorkspaceAuthContext | undefined;
}): WorkspaceAuthContext | undefined =>
  isDefined(authContext) && isDefined(persona.permissions.explicitObjectGrants)
    ? buildAgentRunAuthContext({
        authContext,
        agentId: persona.agentId ?? undefined,
        scope: persona.permissions.scope,
        application: persona.application,
      })
    : undefined;
