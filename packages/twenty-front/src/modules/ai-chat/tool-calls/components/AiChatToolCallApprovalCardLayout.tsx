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

const StyledTitleWithRecord = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[1]};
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

  const getTitle = () => {
    if (!isDefined(record)) {
      return title;
    }

    return (
      <StyledTitleWithRecord>
        {title}
        <AiChatToolCallApprovalRecord
          objectNameSingular={record.objectNameSingular}
          recordId={record.recordId}
        />
      </StyledTitleWithRecord>
    );
  };

  return (
    <ApprovalCard
      title={getTitle()}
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
