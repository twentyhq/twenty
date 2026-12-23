import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

import { type RunAuthority } from 'src/engine/core-modules/run-identity/types/run-identity.schema';

const legacyCallerSchema = z.object({
  runAsWorkspaceMemberId: z.string().nullish(),
  callerWorkspaceMemberId: z.string().optional(),
  callerApiKeyId: z.string().optional(),
});

// TODO(@FelixMalfait): remove once no run suspended before identities were recorded is left
export const upgradeLegacyAgentApiRunCallerRef = (ref: unknown): unknown => {
  if (!isPlainObject(ref) || 'identity' in ref) {
    return ref;
  }

  const { runAsWorkspaceMemberId, callerWorkspaceMemberId, callerApiKeyId } =
    legacyCallerSchema.parse(ref);
  const workspaceMemberId = runAsWorkspaceMemberId ?? callerWorkspaceMemberId;

  let authority: RunAuthority = { type: 'application' };

  if (isDefined(workspaceMemberId)) {
    authority = { type: 'workspaceMember', workspaceMemberId };
  } else if (isDefined(callerApiKeyId)) {
    authority = { type: 'apiKey', apiKeyId: callerApiKeyId };
  }

  return { ...ref, identity: { authority, limits: [] } };
};
