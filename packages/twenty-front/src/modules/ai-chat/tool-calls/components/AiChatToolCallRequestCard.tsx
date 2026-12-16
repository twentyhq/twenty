import { type ReactElement } from 'react';
import { ApprovalCard } from 'twenty-ui/components/feedback';

import { AiChatAskCard } from '@/ai-chat/tool-calls/components/AiChatAskCard';
import { AiChatPausingToolStatusRenderer } from '@/ai-chat/tool-calls/components/AiChatPausingToolStatusRenderer';
import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';

type AiChatToolCallRequestCardProps = {
  request: AiChatToolCallRequest;
  questionPager?: ReactElement;
  isFrontComponentActive: boolean;
};

export const AiChatToolCallRequestCard = ({
  request,
  questionPager,
  isFrontComponentActive,
}: AiChatToolCallRequestCardProps) => {
  if (request.status === 'pending') {
    return (
      <AiChatAskCard
        pendingToolCall={request.pendingToolCall}
        questionPager={questionPager}
        isActive={isFrontComponentActive}
      />
    );
  }

  return (
    <ApprovalCard contentVariant="plain" actions={questionPager}>
      <AiChatPausingToolStatusRenderer
        toolPart={request.toolPart}
        isStreaming={false}
      />
    </ApprovalCard>
  );
};
