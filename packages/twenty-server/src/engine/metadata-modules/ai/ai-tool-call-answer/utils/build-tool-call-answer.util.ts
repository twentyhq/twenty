import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { resolveMessageSenderApplicationId } from 'src/engine/metadata-modules/ai/ai-chat/utils/resolve-message-sender-application-id.util';
import { type ToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/types/tool-call-answer.type';

export const buildToolCallAnswer = ({
  output,
  workspaceMemberId,
  workspaceId,
}: Pick<ToolCallAnswer, 'output' | 'workspaceMemberId'> & {
  workspaceId: string;
}): ToolCallAnswer => {
  const requestAuthContext = workspaceAuthContextStorage.getStore();

  return {
    output,
    workspaceMemberId,
    applicationId: resolveMessageSenderApplicationId({
      workspaceId,
      workspaceMemberId,
    }),
    userSessionVariant:
      isDefined(requestAuthContext) && isUserAuthContext(requestAuthContext)
        ? requestAuthContext.userSessionVariant
        : 'standard',
  };
};
