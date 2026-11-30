import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';

import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { AiChatToolCallApprovalCardHeader } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalCardHeader';
import { StyledAiChatAskCard } from '@/ai-chat/tool-calls/components/StyledAiChatAskCard';
import { StyledAiChatAskCardFooter } from '@/ai-chat/tool-calls/components/StyledAiChatAskCardFooter';
import { StyledAiChatAskCardHint } from '@/ai-chat/tool-calls/components/StyledAiChatAskCardHint';
import { StyledAiChatToolCallApprovalCardBody } from '@/ai-chat/tool-calls/components/StyledAiChatToolCallApprovalCardBody';
import { useAiChatAskCardFieldFocus } from '@/ai-chat/tool-calls/hooks/useAiChatAskCardFieldFocus';
import { type AiChatToolCallApprovalCardRecord } from '@/ai-chat/tool-calls/types/AiChatToolCallApprovalCardRecord';

type AiChatToolCallApprovalCardLayoutProps = {
  title: string;
  record?: AiChatToolCallApprovalCardRecord;
  Icon?: IconComponent;
  hint?: string;
  actions: ReactNode;
  children: ReactNode;
  isContentBoxed?: boolean;
};

export const AiChatToolCallApprovalCardLayout = ({
  title,
  record,
  Icon,
  hint,
  actions,
  children,
  isContentBoxed = true,
}: AiChatToolCallApprovalCardLayoutProps) => {
  const { handleFieldFocus, handleFieldBlur } = useAiChatAskCardFieldFocus();

  return (
    <StyledAiChatAskCard isPadded data-blocking-tool-card>
      <AiChatToolCallApprovalCardHeader
        title={title}
        record={record}
        Icon={Icon}
      />
      <StyledAiChatToolCallApprovalCardBody
        isBoxed={isContentBoxed}
        onFocus={handleFieldFocus}
        onBlur={handleFieldBlur}
      >
        {children}
      </StyledAiChatToolCallApprovalCardBody>
      <StyledAiChatAskCardFooter>
        {isDefined(hint) && (
          <StyledAiChatAskCardHint>
            <TextWithChatReferences text={hint} />
          </StyledAiChatAskCardHint>
        )}
        {actions}
      </StyledAiChatAskCardFooter>
    </StyledAiChatAskCard>
  );
};
