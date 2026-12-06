import {
  isFrontComponentProposedToolCall,
  type ProposedToolCall,
} from 'twenty-shared/ai';

import { AgentToolCallApprovalArgumentsCard } from '@/ai-chat/tool-calls/components/AgentToolCallApprovalArgumentsCard';
import { AgentToolCallApprovalEmailCard } from '@/ai-chat/tool-calls/components/AgentToolCallApprovalEmailCard';
import { AgentToolCallApprovalFrontComponentCard } from '@/ai-chat/tool-calls/components/AgentToolCallApprovalFrontComponentCard';

type AgentToolCallApprovalCardProps = {
  toolCallId: string;
  proposal: ProposedToolCall;
  isActive?: boolean;
};

export const AgentToolCallApprovalCard = ({
  toolCallId,
  proposal,
  isActive = true,
}: AgentToolCallApprovalCardProps) => {
  if (isFrontComponentProposedToolCall(proposal)) {
    return (
      <AgentToolCallApprovalFrontComponentCard
        toolCallId={toolCallId}
        proposal={proposal}
        isActive={isActive}
      />
    );
  }

  return proposal.template === 'email' ? (
    <AgentToolCallApprovalEmailCard
      toolCallId={toolCallId}
      proposal={proposal}
    />
  ) : (
    <AgentToolCallApprovalArgumentsCard
      toolCallId={toolCallId}
      proposal={proposal}
    />
  );
};
