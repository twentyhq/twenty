import { styled } from '@linaria/react';
import { type ReactNode, useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { type IconComponent } from 'twenty-ui/icon';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { AiChatToolCallApprovalRecord } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecord';
import { AiChatToolCallRequestStackContext } from '@/ai-chat/tool-calls/contexts/AiChatToolCallRequestStackContext';
import { useAiChatAskCardFieldFocus } from '@/ai-chat/tool-calls/hooks/useAiChatAskCardFieldFocus';
import { type AiChatToolCallApprovalCardRecord } from '@/ai-chat/tool-calls/types/AiChatToolCallApprovalCardRecord';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

const StyledTitleContent = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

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
  const theme = useTheme();
  const { pager } = useContext(AiChatToolCallRequestStackContext);
  const { handleFieldFocus, handleFieldBlur } = useAiChatAskCardFieldFocus();

  return (
    <ApprovalCard
      title={
        <StyledTitleContent>
          <OverflowingTextWithTooltip
            text={title}
            tooltipDelay={TooltipDelay.shortDelay}
            isTooltipMultiline
          />
          {isDefined(record) && (
            <AiChatToolCallApprovalRecord
              objectNameSingular={record.objectNameSingular}
              recordId={record.recordId}
            />
          )}
        </StyledTitleContent>
      }
      icon={isDefined(Icon) ? <Icon size={theme.icon.size.md} /> : undefined}
      hint={
        isDefined(hint) ? <TextWithChatReferences text={hint} /> : undefined
      }
      actions={
        <>
          {pager}
          {actions}
        </>
      }
      contentVariant={isContentBoxed ? 'boxed' : 'plain'}
      onFocus={handleFieldFocus}
      onBlur={handleFieldBlur}
    >
      {children}
    </ApprovalCard>
  );
};
