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

type AiChatAnsweredToolCallRequestProps = {
  toolPart: ToolUIPart | DynamicToolUIPart;
};

export const AiChatAnsweredToolCallRequest = ({
  toolPart,
}: AiChatAnsweredToolCallRequestProps) => {
  switch (getToolName(toolPart)) {
    case ASK_QUESTION_TOOL_NAME:
    case ASK_QUESTIONS_TOOL_NAME:
      return (
        <AiChatQuestionStatusRenderer
          toolPart={toolPart}
          isStreaming={false}
          isInRequestStack
        />
      );
    case PROPOSE_TOOL_CALL_TOOL_NAME:
      return (
        <AiChatToolCallApprovalStatusRenderer
          toolPart={toolPart}
          isStreaming={false}
          isInRequestStack
        />
      );
    case REQUEST_FORM_TOOL_NAME:
      return (
        <AiChatFormStatusRenderer
          toolPart={toolPart}
          isStreaming={false}
          isInRequestStack
        />
      );
    default:
      return null;
  }
};
