import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getAuthContextLimits } from 'src/engine/core-modules/auth/utils/get-auth-context-limits.util';
import { buildRunLimits } from 'src/engine/core-modules/run-identity/utils/build-run-limits.util';

// Neither the caller's agent nor its OAuth client is one of its limits, yet the function's token must stay within them
export const getLogicFunctionTokenLimits = (
  authContext: WorkspaceAuthContext,
) =>
  buildRunLimits({
    agentId: 'agentId' in authContext ? authContext.agentId : undefined,
    application:
      'application' in authContext ? authContext.application : undefined,
    limits: getAuthContextLimits(authContext),
  });
