import { type ReactNode } from 'react';
import { type FrontComponentToolCall } from 'twenty-sdk/front-component';
import { type ToolCallApprovalResponse } from 'twenty-shared/ai';

import { AiChatToolFrontComponent } from '@/ai-chat/tool-calls/components/AiChatToolFrontComponent';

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
  return (
    <AiChatToolFrontComponent
      frontComponentId={frontComponentId}
      toolCall={toolCall}
      onToolCallApprovalAnswer={onToolCallApprovalAnswer}
      unavailableFallback={fallback}
      errorFallback={fallback}
      isBoxed={false}
    />
  );
};
