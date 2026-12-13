import {
  isFrontComponentProposedToolCall,
  type ProposedToolCall,
} from 'twenty-shared/ai';

import { AiChatToolCallApprovalApplicationCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalApplicationCard';
import { AiChatToolCallApprovalArgumentsCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalArgumentsCard';
import { AiChatToolCallApprovalEmailCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalEmailCard';
import { AiChatToolCallApprovalFrontComponentCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalFrontComponentCard';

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

  // TODO: once more tools need their own card, consider a registry keyed by template,
  // here and in resolveProposedToolCall on the server
  if (proposal.template === 'application') {
    return (
      <AiChatToolCallApprovalApplicationCard
        toolCallId={toolCallId}
        proposal={proposal}
      />
    );
  }

  return proposal.template === 'email' ? (
    <AiChatToolCallApprovalEmailCard
      toolCallId={toolCallId}
      proposal={proposal}
    />
  ) : (
    <AiChatToolCallApprovalArgumentsCard
      toolCallId={toolCallId}
      proposal={proposal}
    />
  );
};
