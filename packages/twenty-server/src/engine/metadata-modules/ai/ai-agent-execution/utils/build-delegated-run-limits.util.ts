import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getAuthContextLimits } from 'src/engine/core-modules/auth/utils/get-auth-context-limits.util';
import { buildRunLimits } from 'src/engine/core-modules/run-identity/utils/build-run-limits.util';

// The delegating run's own agent is added, so the run it starts never reaches past it
export const buildDelegatedRunLimits = (
  parentRunAuthContext: WorkspaceAuthContext,
): AccessLimit[] =>
  buildRunLimits({
    limits: getAuthContextLimits(parentRunAuthContext),
    agentId:
      'agentId' in parentRunAuthContext
        ? parentRunAuthContext.agentId
        : undefined,
  });
