import { assertUnreachable } from 'twenty-shared/utils';

import { AgentFormCard } from '@/ai-chat/tool-calls/components/AgentFormCard';
import { AgentQuestionCard } from '@/ai-chat/tool-calls/components/AgentQuestionCard';
import { AgentToolCallApprovalCard } from '@/ai-chat/tool-calls/components/AgentToolCallApprovalCard';
import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';

type AgentAskCardProps = {
  pendingToolCall: AiChatPendingToolCall;
  isActive?: boolean;
};

export const AgentAskCard = ({
  pendingToolCall,
  isActive = true,
}: AgentAskCardProps) => {
  switch (pendingToolCall.kind) {
    case 'question':
      return <AgentQuestionCard pendingQuestion={pendingToolCall} />;
    case 'form':
      return (
        <AgentFormCard
          toolCallId={pendingToolCall.toolCallId}
          fields={pendingToolCall.fields}
        />
      );
    case 'toolCallApproval':
      return (
        <AgentToolCallApprovalCard
          toolCallId={pendingToolCall.toolCallId}
          proposal={pendingToolCall.proposal}
          isActive={isActive}
        />
      );
    default:
      return assertUnreachable(pendingToolCall);
  }
};
