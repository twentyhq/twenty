import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getAuthContextLimits } from 'src/engine/core-modules/auth/utils/get-auth-context-limits.util';
import { buildRunLimits } from 'src/engine/core-modules/run-identity/utils/build-run-limits.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

// A delegated run acts as its parent's caller does today, within the limits its parent handed over.
// Limits are only ever added, so no change to the caller can take one away
export const buildDelegatedRunAuthContext = ({
  parentCallerAuthContext,
  limits,
}: {
  parentCallerAuthContext: WorkspaceAuthContext;
  limits: AccessLimit[];
}): WorkspaceAuthContext => {
  switch (parentCallerAuthContext.type) {
    case 'user':
    case 'apiKey':
    case 'application':
      return {
        ...parentCallerAuthContext,
        limits: buildRunLimits({
          limits: [...getAuthContextLimits(parentCallerAuthContext), ...limits],
        }),
      };
    default:
      throw new AiException(
        `An agent cannot run with a ${parentCallerAuthContext.type} auth context`,
        AiExceptionCode.AGENT_EXECUTION_FAILED,
      );
  }
};
