import { type ReactNode, useContext } from 'react';
import { type FrontComponentToolCall } from 'twenty-sdk/front-component';
import { type ToolCallApprovalResponse } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { type IconComponent } from 'twenty-ui/icon';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { useTheme } from 'twenty-ui/theme';

import { AiChatToolFrontComponent } from '@/ai-chat/tool-calls/components/AiChatToolFrontComponent';
import { AiChatToolCallRequestStackContext } from '@/ai-chat/tool-calls/contexts/AiChatToolCallRequestStackContext';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

type AiChatToolCallApprovalFrontComponentProps = {
  title: string;
  Icon: IconComponent;
  frontComponentId: string;
  toolCall: FrontComponentToolCall;
  onToolCallApprovalAnswer: (response: ToolCallApprovalResponse) => void;
  fallback: ReactNode;
};

export const AiChatToolCallApprovalFrontComponent = ({
  title,
  Icon,
  frontComponentId,
  toolCall,
  onToolCallApprovalAnswer,
  fallback,
}: AiChatToolCallApprovalFrontComponentProps) => {
  const theme = useTheme();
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
      <ApprovalCard
        title={
          <OverflowingTextWithTooltip
            text={title}
            tooltipDelay={TooltipDelay.shortDelay}
            isTooltipMultiline
          />
        }
        icon={<Icon size={theme.icon.size.md} />}
        headerAction={pager}
      />
      <AiChatToolCallRequestStackContext.Provider value={{ pager: null }}>
        {frontComponent}
      </AiChatToolCallRequestStackContext.Provider>
    </>
  );
};
