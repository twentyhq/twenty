import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getAuthContextLimits } from 'src/engine/core-modules/auth/utils/get-auth-context-limits.util';
import { buildRunLimits } from 'src/engine/core-modules/run-identity/utils/build-run-limits.util';

// The caller's agent is not one of its limits, yet the function's token must stay within it
export const getLogicFunctionTokenLimits = (
  authContext: WorkspaceAuthContext,
) =>
  buildRunLimits({
    agentId: 'agentId' in authContext ? authContext.agentId : undefined,
    limits: getAuthContextLimits(authContext),
  });
