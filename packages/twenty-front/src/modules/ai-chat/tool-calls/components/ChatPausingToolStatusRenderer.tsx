import { type DynamicToolUIPart, getToolName, type ToolUIPart } from 'ai';
import {
  ASK_QUESTION_TOOL_NAME,
  ASK_QUESTIONS_TOOL_NAME,
  PROPOSE_TOOL_CALL_TOOL_NAME,
  REQUEST_FORM_TOOL_NAME,
} from 'twenty-shared/ai';

import { ChatFormStatusRenderer } from '@/ai-chat/tool-calls/components/ChatFormStatusRenderer';
import { ChatQuestionStatusRenderer } from '@/ai-chat/tool-calls/components/ChatQuestionStatusRenderer';
import { ChatToolCallApprovalStatusRenderer } from '@/ai-chat/tool-calls/components/ChatToolCallApprovalStatusRenderer';
import { useIsAiChatToolCallInRequestStack } from '@/ai-chat/tool-calls/hooks/useIsAiChatToolCallInRequestStack';

type AiChatPausingToolStatusRendererProps = {
  toolPart: ToolUIPart | DynamicToolUIPart;
  isStreaming: boolean;
  isInThread?: boolean;
};

export const ChatPausingToolStatusRenderer = ({
  toolPart,
  isStreaming,
  isInThread = false,
}: AiChatPausingToolStatusRendererProps) => {
  const isInRequestStack = useIsAiChatToolCallInRequestStack(
    toolPart.toolCallId,
  );

  if (isInThread && isInRequestStack) {
    return null;
  }

  switch (getToolName(toolPart)) {
    case ASK_QUESTION_TOOL_NAME:
    case ASK_QUESTIONS_TOOL_NAME:
      return (
        <ChatQuestionStatusRenderer
          toolPart={toolPart}
          isStreaming={isStreaming}
        />
      );
    case PROPOSE_TOOL_CALL_TOOL_NAME:
      return (
        <ChatToolCallApprovalStatusRenderer
          toolPart={toolPart}
          isStreaming={isStreaming}
        />
      );
    case REQUEST_FORM_TOOL_NAME:
      return (
        <ChatFormStatusRenderer toolPart={toolPart} isStreaming={isStreaming} />
      );
    default:
      return null;
  }
};
