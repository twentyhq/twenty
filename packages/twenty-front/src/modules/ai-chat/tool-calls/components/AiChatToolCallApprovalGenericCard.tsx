import { type ProposedToolCall } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AiChatToolCallApprovalAppCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalAppCard';
import { AiChatToolCallApprovalArgumentsCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalArgumentsCard';
import { useFrontComponentIdByToolName } from '@/ai-chat/tool-calls/hooks/useFrontComponentIdByToolName';

type AiChatToolCallApprovalGenericCardProps = {
  toolCallId: string;
  proposal: ProposedToolCall;
};

export const AiChatToolCallApprovalGenericCard = ({
  toolCallId,
  proposal,
}: AiChatToolCallApprovalGenericCardProps) => {
  const toolFrontComponentId = useFrontComponentIdByToolName().get(
    proposal.toolName,
  );

  return isDefined(toolFrontComponentId) ? (
    <AiChatToolCallApprovalAppCard
      toolCallId={toolCallId}
      proposal={proposal}
      frontComponentId={toolFrontComponentId}
    />
  ) : (
    <AiChatToolCallApprovalArgumentsCard
      toolCallId={toolCallId}
      proposal={proposal}
    />
  );
};
