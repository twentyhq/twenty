import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { type UserSessionVariant } from 'src/engine/core-modules/auth/types/user-session-variant.type';
import { type ToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/types/tool-call-answer.type';

const USER_SESSION_VARIANT_BY_NAME: Record<
  UserSessionVariant,
  UserSessionVariant
> = {
  standard: 'standard',
  serverImpersonated: 'serverImpersonated',
  workspaceImpersonated: 'workspaceImpersonated',
  playground: 'playground',
};

export const readQueuedToolCallAnswer = (
  toolOutput: unknown,
): ToolCallAnswer | null => {
  if (!isPlainObject(toolOutput) || !isPlainObject(toolOutput.queuedAnswer)) {
    return null;
  }

  const {
    output,
    workspaceMemberId,
    applicationId,
    userSessionVariant: storedUserSessionVariant,
  } = toolOutput.queuedAnswer;
  const userSessionVariant = Object.values(USER_SESSION_VARIANT_BY_NAME).find(
    (variant) => variant === storedUserSessionVariant,
  );

  if (
    !isPlainObject(output) ||
    !isNonEmptyString(workspaceMemberId) ||
    !isDefined(userSessionVariant)
  ) {
    return null;
  }

  return {
    output,
    workspaceMemberId,
    applicationId: isNonEmptyString(applicationId) ? applicationId : null,
    userSessionVariant,
  };
};
