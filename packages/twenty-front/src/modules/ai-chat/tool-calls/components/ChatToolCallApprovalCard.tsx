import {
  isFrontComponentProposedToolCall,
  type ProposedToolCall,
} from 'twenty-shared/ai';

import { ChatToolCallApprovalArgumentsCard } from '@/ai-chat/tool-calls/components/ChatToolCallApprovalArgumentsCard';
import { ChatToolCallApprovalEmailCard } from '@/ai-chat/tool-calls/components/ChatToolCallApprovalEmailCard';
import { ChatToolCallApprovalFrontComponentCard } from '@/ai-chat/tool-calls/components/ChatToolCallApprovalFrontComponentCard';

type AiChatToolCallApprovalCardProps = {
  toolCallId: string;
  proposal: ProposedToolCall;
  isActive?: boolean;
};

export const ChatToolCallApprovalCard = ({
  toolCallId,
  proposal,
  isActive = true,
}: AiChatToolCallApprovalCardProps) => {
  if (isFrontComponentProposedToolCall(proposal)) {
    return (
      <ChatToolCallApprovalFrontComponentCard
        toolCallId={toolCallId}
        proposal={proposal}
        isActive={isActive}
      />
    );
  }

  return proposal.template === 'email' ? (
    <ChatToolCallApprovalEmailCard
      toolCallId={toolCallId}
      proposal={proposal}
    />
  ) : (
    <ChatToolCallApprovalArgumentsCard
      toolCallId={toolCallId}
      proposal={proposal}
    />
  );
};
