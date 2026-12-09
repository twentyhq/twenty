import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { type IconComponent } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { AiChatToolCallApprovalRecord } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecord';
import { useAiChatAskCardFieldFocus } from '@/ai-chat/tool-calls/hooks/useAiChatAskCardFieldFocus';
import { type AiChatToolCallApprovalCardRecord } from '@/ai-chat/tool-calls/types/AiChatToolCallApprovalCardRecord';

const StyledTitleContent = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledTitle = styled.div`
  flex-shrink: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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
  const { handleFieldFocus, handleFieldBlur } = useAiChatAskCardFieldFocus();

  return (
    <ApprovalCard
      title={
        <StyledTitleContent>
          <StyledTitle>{title}</StyledTitle>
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
      actions={actions}
      contentVariant={isContentBoxed ? 'boxed' : 'plain'}
      onFocus={handleFieldFocus}
      onBlur={handleFieldBlur}
    >
      {children}
    </ApprovalCard>
  );
};
