import { type ReactNode, useContext } from 'react';
import { type FrontComponentToolCall } from 'twenty-sdk/front-component';
import { type ToolCallApprovalResponse } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';

import { AiChatToolFrontComponent } from '@/ai-chat/tool-calls/components/AiChatToolFrontComponent';
import { AiChatToolCallRequestStackContext } from '@/ai-chat/tool-calls/contexts/AiChatToolCallRequestStackContext';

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
  const { pager } = useContext(AiChatToolCallRequestStackContext);

  const frontComponent = (
    <AiChatToolFrontComponent
      frontComponentId={frontComponentId}
      toolCall={toolCall}
      onToolCallApprovalAnswer={onToolCallApprovalAnswer}
      unavailableFallback={fallback}
      errorFallback={fallback}
      isBoxed={false}
    />
  );

  if (!isDefined(pager)) {
    return frontComponent;
  }

  return (
    <>
      <AiChatToolCallRequestStackContext.Provider value={{ pager: null }}>
        {frontComponent}
      </AiChatToolCallRequestStackContext.Provider>
      <ApprovalCard actions={pager} />
    </>
  );
};
