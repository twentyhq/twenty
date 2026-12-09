import { type ReactNode, useContext, useState } from 'react';
import { type FrontComponentToolCall } from 'twenty-sdk/front-component';
import { type ToolCallApprovalResponse } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import {
  ApprovalCard,
  ApprovalCardPagerProvider,
} from 'twenty-ui/components/feedback';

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
  const [isPagerDrawnByFrontComponent, setIsPagerDrawnByFrontComponent] =
    useState(false);

  return (
    <>
      <ApprovalCardPagerProvider pager={null}>
        <AiChatToolFrontComponent
          frontComponentId={frontComponentId}
          toolCall={toolCall}
          onToolCallApprovalAnswer={onToolCallApprovalAnswer}
          toolCallRequestPager={
            isDefined(toolCallRequestPager)
              ? {
                  ...toolCallRequestPager,
                  onDrawnChange: setIsPagerDrawnByFrontComponent,
                }
              : undefined
          }
          unavailableFallback={fallback}
          errorFallback={fallback}
          isBoxed={false}
        />
      </ApprovalCardPagerProvider>
      {isDefined(toolCallRequestPager) && !isPagerDrawnByFrontComponent && (
        <ApprovalCard />
      )}
    </>
  );
};
