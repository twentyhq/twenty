import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

import { type RunAuthority } from 'src/engine/core-modules/run-identity/types/run-identity.schema';

const legacyCallerSchema = z.object({
  runAsWorkspaceMemberId: z.string().nullish(),
  callerWorkspaceMemberId: z.string().optional(),
  callerApiKeyId: z.string().optional(),
});

const buildLegacyAuthority = (legacyCaller: unknown): RunAuthority => {
  const { runAsWorkspaceMemberId, callerWorkspaceMemberId, callerApiKeyId } =
    legacyCallerSchema.parse(legacyCaller);
  const workspaceMemberId = runAsWorkspaceMemberId ?? callerWorkspaceMemberId;

  if (isDefined(workspaceMemberId)) {
    return { type: 'workspaceMember', workspaceMemberId };
  }

  return isDefined(callerApiKeyId)
    ? { type: 'apiKey', apiKeyId: callerApiKeyId }
    : { type: 'application' };
};

// TODO(@FelixMalfait): remove once no run suspended before identities were recorded is left
export const upgradeLegacyAgentApiRunCallerRef = (ref: unknown): unknown =>
  !isPlainObject(ref) || 'identity' in ref
    ? ref
    : {
        ...ref,
        identity: { authority: buildLegacyAuthority(ref), limits: [] },
      };
