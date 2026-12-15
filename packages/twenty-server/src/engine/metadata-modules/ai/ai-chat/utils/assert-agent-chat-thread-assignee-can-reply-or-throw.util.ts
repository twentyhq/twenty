import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

export const assertAgentChatThreadAssigneeCanReplyOrThrow = (
  isAssigneeAbleToReply: boolean,
): void => {
  if (!isAssigneeAbleToReply) {
    throw new AiException(
      'The assignee cannot reply in the chat',
      AiExceptionCode.CHAT_THREAD_ASSIGNEE_CANNOT_REPLY,
    );
  }
};
