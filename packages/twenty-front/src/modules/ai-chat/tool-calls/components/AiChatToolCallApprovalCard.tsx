import {
  isFrontComponentProposedToolCall,
  type ProposedToolCall,
} from 'twenty-shared/ai';

import { AiChatToolCallApprovalArgumentsCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalArgumentsCard';
import { AiChatToolCallApprovalEmailCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalEmailCard';
import { AiChatToolCallApprovalFrontComponentCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalFrontComponentCard';
import { AiChatToolCallApprovalGenericCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalGenericCard';

type AiChatToolCallApprovalCardProps = {
  toolCallId: string;
  proposal: ProposedToolCall;
  isActive?: boolean;
};

export const AiChatToolCallApprovalCard = ({
  toolCallId,
  proposal,
  isActive = true,
}: AiChatToolCallApprovalCardProps) => {
  if (isFrontComponentProposedToolCall(proposal)) {
    return (
      <AiChatToolCallApprovalFrontComponentCard
        toolCallId={toolCallId}
        proposal={proposal}
        isActive={isActive}
      />
    );
  }

  switch (proposal.template) {
    case 'email':
      return (
        <AiChatToolCallApprovalEmailCard
          toolCallId={toolCallId}
          proposal={proposal}
        />
      );
    case 'generic':
      return (
        <AiChatToolCallApprovalGenericCard
          toolCallId={toolCallId}
          proposal={proposal}
        />
      );
    default:
      return (
        <AiChatToolCallApprovalArgumentsCard
          toolCallId={toolCallId}
          proposal={proposal}
        />
      );
  }
};
