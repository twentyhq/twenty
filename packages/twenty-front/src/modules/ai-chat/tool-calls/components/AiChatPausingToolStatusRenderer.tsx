import { type DynamicToolUIPart, getToolName, type ToolUIPart } from 'ai';
import {
  ASK_QUESTION_TOOL_NAME,
  ASK_QUESTIONS_TOOL_NAME,
  PROPOSE_TOOL_CALL_TOOL_NAME,
  REQUEST_FORM_TOOL_NAME,
} from 'twenty-shared/ai';

import { AiChatFormStatusRenderer } from '@/ai-chat/tool-calls/components/AiChatFormStatusRenderer';
import { AiChatQuestionStatusRenderer } from '@/ai-chat/tool-calls/components/AiChatQuestionStatusRenderer';
import { AiChatToolCallApprovalStatusRenderer } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalStatusRenderer';
import { useIsAiChatToolCallInRequestStack } from '@/ai-chat/tool-calls/hooks/useIsAiChatToolCallInRequestStack';

type AiChatPausingToolStatusRendererProps = {
  toolPart: ToolUIPart | DynamicToolUIPart;
  isStreaming: boolean;
  isInThread?: boolean;
};

export const AiChatPausingToolStatusRenderer = ({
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
        <AiChatQuestionStatusRenderer
          toolPart={toolPart}
          isStreaming={isStreaming}
        />
      );
    case PROPOSE_TOOL_CALL_TOOL_NAME:
      return (
        <AiChatToolCallApprovalStatusRenderer
          toolPart={toolPart}
          isStreaming={isStreaming}
        />
      );
    case REQUEST_FORM_TOOL_NAME:
      return (
        <AiChatFormStatusRenderer
          toolPart={toolPart}
          isStreaming={isStreaming}
        />
      );
    default:
      return null;
  }
};
