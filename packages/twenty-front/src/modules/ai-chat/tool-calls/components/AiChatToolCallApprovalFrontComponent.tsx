import { type ReactNode, useContext } from 'react';
import { type FrontComponentToolCall } from 'twenty-sdk/front-component';
import { type ToolCallApprovalResponse } from 'twenty-shared/ai';

import { AiChatToolFrontComponent } from '@/ai-chat/tool-calls/components/AiChatToolFrontComponent';
import { AiChatToolCallRequestPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatToolCallRequestPagerContext';

type AiChatToolCallApprovalFrontComponentProps = {
  frontComponentId: string;
  toolCall: FrontComponentToolCall;
  onToolCallApprovalAnswer: (response: ToolCallApprovalResponse) => void;
  fallback: ReactNode;
};

export const AiChatToolCallApprovalFrontComponent = ({
  frontComponentId,
  toolCall,
  onToolCallApprovalAnswer,
  fallback,
}: AiChatToolCallApprovalFrontComponentProps) => {
  const toolCallRequestPager = useContext(AiChatToolCallRequestPagerContext);

  return (
    <AiChatToolFrontComponent
      frontComponentId={frontComponentId}
      toolCall={toolCall}
      onToolCallApprovalAnswer={onToolCallApprovalAnswer}
      toolCallRequestPager={toolCallRequestPager ?? undefined}
      unavailableFallback={fallback}
      errorFallback={fallback}
      isBoxed={false}
    />
  );
};
