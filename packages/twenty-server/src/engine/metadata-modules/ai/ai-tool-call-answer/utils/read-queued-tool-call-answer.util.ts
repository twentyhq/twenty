import { isNonEmptyString, isString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

import { type UserSessionVariant } from 'src/engine/core-modules/auth/types/user-session-variant.type';
import { type ToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/types/tool-call-answer.type';

const USER_SESSION_VARIANTS: Record<UserSessionVariant, true> = {
  standard: true,
  serverImpersonated: true,
  workspaceImpersonated: true,
  playground: true,
};

const isUserSessionVariant = (value: unknown): value is UserSessionVariant =>
  isString(value) &&
  Object.prototype.hasOwnProperty.call(USER_SESSION_VARIANTS, value);

export const readQueuedToolCallAnswer = (
  toolOutput: unknown,
): ToolCallAnswer | null => {
  if (!isPlainObject(toolOutput) || !isPlainObject(toolOutput.queuedAnswer)) {
    return null;
  }

  const { output, workspaceMemberId, applicationId, userSessionVariant } =
    toolOutput.queuedAnswer;

  if (
    !isPlainObject(output) ||
    !isNonEmptyString(workspaceMemberId) ||
    !isUserSessionVariant(userSessionVariant)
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
