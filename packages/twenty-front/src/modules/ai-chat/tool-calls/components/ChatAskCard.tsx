import { assertUnreachable } from 'twenty-shared/utils';

import { ChatFormCard } from '@/ai-chat/tool-calls/components/ChatFormCard';
import { ChatQuestionCard } from '@/ai-chat/tool-calls/components/ChatQuestionCard';
import { ChatToolCallApprovalCard } from '@/ai-chat/tool-calls/components/ChatToolCallApprovalCard';
import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';

type AiChatAskCardProps = {
  pendingToolCall: AiChatPendingToolCall;
  isActive?: boolean;
};

export const ChatAskCard = ({
  pendingToolCall,
  isActive = true,
}: AiChatAskCardProps) => {
  switch (pendingToolCall.kind) {
    case 'question':
      return <ChatQuestionCard pendingQuestion={pendingToolCall} />;
    case 'form':
      return (
        <ChatFormCard
          toolCallId={pendingToolCall.toolCallId}
          fields={pendingToolCall.fields}
        />
      );
    case 'toolCallApproval':
      return (
        <ChatToolCallApprovalCard
          toolCallId={pendingToolCall.toolCallId}
          proposal={pendingToolCall.proposal}
          isActive={isActive}
        />
      );
    default:
      return assertUnreachable(pendingToolCall);
  }
};
