import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { AiChatToolCallApprovalRecord } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecord';
import { type AiChatToolCallApprovalCardRecord } from '@/ai-chat/tool-calls/types/AiChatToolCallApprovalCardRecord';

const StyledHeader = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing['0.5']};
  padding-left: ${themeCssVariables.spacing[1]};
`;

const StyledTitleRow = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[2]};
  min-height: ${themeCssVariables.spacing[6]};
  min-width: 0;
`;

const StyledIcon = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  display: inline-flex;
  flex-shrink: 0;
`;

const StyledTitleContent = styled.span`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledTitle = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledSummary = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  overflow-wrap: anywhere;
`;

type AiChatToolCallApprovalCardHeaderProps = {
  title: string;
  record?: AiChatToolCallApprovalCardRecord;
  Icon?: IconComponent;
  summary?: string;
};

export const AiChatToolCallApprovalCardHeader = ({
  title,
  record,
  Icon,
  summary,
}: AiChatToolCallApprovalCardHeaderProps) => {
  const theme = useTheme();

  return (
    <StyledHeader>
      <StyledTitleRow>
        {isDefined(Icon) && (
          <StyledIcon aria-hidden="true">
            <Icon size={theme.icon.size.md} />
          </StyledIcon>
        )}
        <StyledTitleContent>
          <StyledTitle>{title}</StyledTitle>
          {isDefined(record) && (
            <AiChatToolCallApprovalRecord
              objectNameSingular={record.objectNameSingular}
              recordId={record.recordId}
            />
          )}
        </StyledTitleContent>
      </StyledTitleRow>
      {isDefined(summary) && (
        <StyledSummary>
          <TextWithChatReferences text={summary} />
        </StyledSummary>
      )}
    </StyledHeader>
  );
};
