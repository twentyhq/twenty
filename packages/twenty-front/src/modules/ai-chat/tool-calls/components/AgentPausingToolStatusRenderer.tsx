import { type DynamicToolUIPart, getToolName, type ToolUIPart } from 'ai';
import {
  ASK_QUESTION_TOOL_NAME,
  ASK_QUESTIONS_TOOL_NAME,
  PROPOSE_TOOL_CALL_TOOL_NAME,
  REQUEST_FORM_TOOL_NAME,
} from 'twenty-shared/ai';

import { AgentFormStatusRenderer } from '@/ai-chat/tool-calls/components/AgentFormStatusRenderer';
import { AgentQuestionStatusRenderer } from '@/ai-chat/tool-calls/components/AgentQuestionStatusRenderer';
import { AgentToolCallApprovalStatusRenderer } from '@/ai-chat/tool-calls/components/AgentToolCallApprovalStatusRenderer';
import { useIsAiChatToolCallInRequestStack } from '@/ai-chat/tool-calls/hooks/useIsAiChatToolCallInRequestStack';

type AgentPausingToolStatusRendererProps = {
  toolPart: ToolUIPart | DynamicToolUIPart;
  isStreaming: boolean;
  isInThread?: boolean;
};

export const AgentPausingToolStatusRenderer = ({
  toolPart,
  isStreaming,
  isInThread = false,
}: AgentPausingToolStatusRendererProps) => {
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
        <AgentQuestionStatusRenderer
          toolPart={toolPart}
          isStreaming={isStreaming}
        />
      );
    case PROPOSE_TOOL_CALL_TOOL_NAME:
      return (
        <AgentToolCallApprovalStatusRenderer
          toolPart={toolPart}
          isStreaming={isStreaming}
        />
      );
    case REQUEST_FORM_TOOL_NAME:
      return (
        <AgentFormStatusRenderer
          toolPart={toolPart}
          isStreaming={isStreaming}
        />
      );
    default:
      return null;
  }
};
