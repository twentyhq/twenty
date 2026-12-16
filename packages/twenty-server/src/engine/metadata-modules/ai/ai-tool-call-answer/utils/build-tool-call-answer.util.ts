import { isDefined } from 'twenty-shared/utils';

import { type UserSessionVariant } from 'src/engine/core-modules/auth/types/user-session-variant.type';
import { type ToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/types/tool-call-answer.type';

type AnsweringRequestAuthContext = {
  workspace: { id: string };
  workspaceMemberId: string;
  userSessionVariant: UserSessionVariant;
  application?: { id: string };
};

export const buildToolCallAnswer = ({
  output,
  workspaceMemberId,
  workspaceId,
  requestAuthContext,
  turnApplicationId,
}: Pick<ToolCallAnswer, 'output' | 'workspaceMemberId'> & {
  workspaceId: string;
  requestAuthContext: AnsweringRequestAuthContext | undefined;
  turnApplicationId: string | null;
}): ToolCallAnswer => {
  if (
    !isDefined(requestAuthContext) ||
    requestAuthContext.workspace.id !== workspaceId ||
    requestAuthContext.workspaceMemberId !== workspaceMemberId
  ) {
    return {
      output,
      workspaceMemberId,
      applicationId: turnApplicationId,
      userSessionVariant: 'standard',
    };
  }

  return {
    output,
    workspaceMemberId,
    applicationId: requestAuthContext.application?.id ?? turnApplicationId,
    userSessionVariant: requestAuthContext.userSessionVariant,
  };
};
