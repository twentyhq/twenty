import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type ProposeToolCallToolResult } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { IconMail } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { AiChatApprovalEmailReview } from '@/ai-chat/tool-calls/components/AiChatApprovalEmailReview';
import { StyledAiChatApprovalCardFullBleed } from '@/ai-chat/tool-calls/components/StyledAiChatApprovalCardFullBleed';
import { AiChatToolCallApprovalArgumentsEditor } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalArgumentsEditor';
import { AiChatToolCallApprovalRecord } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecord';
import { AiChatToolCallApprovalRecordChanges } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecordChanges';
import { getProposedToolCallLabel } from '@/ai-chat/tool-calls/utils/getProposedToolCallLabel';
import { getProposedToolCallRecordTarget } from '@/ai-chat/tool-calls/utils/getProposedToolCallRecordTarget';
import { readEmailDraftFromToolArguments } from '@/ai-chat/tool-calls/utils/readEmailDraftFromToolArguments';

const StyledOutcome = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing['0.5']};
`;

const StyledError = styled.div`
  color: ${themeCssVariables.font.color.danger};
`;

const StyledDecision = styled.div`
  color: ${themeCssVariables.font.color.primary};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledTitleStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing['0.5']};
  min-width: 0;
`;

const StyledTitle = styled.div`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledSummary = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-weight: ${themeCssVariables.font.weight.regular};
  line-height: ${themeCssVariables.text.lineHeight.md};
  white-space: normal;
`;

type AiChatToolCallApprovalDecidedDetailsProps = {
  toolCallId: string;
  result: ProposeToolCallToolResult;
};

export const AiChatToolCallApprovalDecidedDetails = ({
  toolCallId,
  result,
}: AiChatToolCallApprovalDecidedDetailsProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { proposal, status, feedback, error } = result;
  const outcomeError =
    error ??
    (status === 'conflict'
      ? t`The record changed since it was proposed, so nothing was run.`
      : undefined);
  const { template } = proposal;
  const { objectNameSingular, recordId } =
    getProposedToolCallRecordTarget(proposal);

  const isEmail = template === 'email';
  const hasRecordFields =
    (template === 'recordCreate' || template === 'recordUpdate') &&
    isDefined(objectNameSingular);
  const isDeletedRecord = template === 'recordDelete' && status === 'approved';

  const getDecisionLabel = () => {
    if (status === 'rejected') {
      return t`Rejected`;
    }

    if (status === 'skipped') {
      return t`Cancelled`;
    }

    return status === 'pending' ? undefined : t`Approved`;
  };

  const decisionLabel = getDecisionLabel();
  const hasOutcome =
    isDefined(decisionLabel) ||
    isNonEmptyString(feedback) ||
    isNonEmptyString(outcomeError);

  return (
    <ApprovalCard
      title={
        <StyledTitleStack>
          <StyledTitle>{getProposedToolCallLabel(proposal)}</StyledTitle>
          {!isEmail && isNonEmptyString(proposal.summary) && (
            <StyledSummary>
              <TextWithChatReferences text={proposal.summary} />
            </StyledSummary>
          )}
        </StyledTitleStack>
      }
      icon={isEmail ? <IconMail size={theme.icon.size.md} /> : undefined}
      contentVariant={isEmail ? 'plain' : 'boxed'}
      hint={
        hasOutcome ? (
          <StyledOutcome>
            {isDefined(decisionLabel) && (
              <StyledDecision>{decisionLabel}</StyledDecision>
            )}
            {isNonEmptyString(feedback) && (
              <div>{t`Feedback: ${feedback}`}</div>
            )}
            {isNonEmptyString(outcomeError) && (
              <StyledError>{outcomeError}</StyledError>
            )}
          </StyledOutcome>
        ) : undefined
      }
    >
      {isEmail && (
        <StyledAiChatApprovalCardFullBleed>
          <AiChatApprovalEmailReview
            draft={readEmailDraftFromToolArguments(proposal.arguments)}
            onDraftChange={() => {}}
            disabled
          />
        </StyledAiChatApprovalCardFullBleed>
      )}
      {isDefined(objectNameSingular) &&
        isDefined(recordId) &&
        !isDeletedRecord && (
          <AiChatToolCallApprovalRecord
            objectNameSingular={objectNameSingular}
            recordId={recordId}
            label={t`Record:`}
          />
        )}
      {hasRecordFields && (
        <AiChatToolCallApprovalRecordChanges
          toolCallId={toolCallId}
          objectNameSingular={objectNameSingular}
          values={proposal.arguments}
          currentValues={
            'currentValues' in proposal ? proposal.currentValues : undefined
          }
          readonly
        />
      )}
      {!isEmail && !hasRecordFields && template !== 'recordDelete' && (
        <AiChatToolCallApprovalArgumentsEditor
          defaultArguments={proposal.arguments}
          readonly
          onChange={() => {}}
        />
      )}
    </ApprovalCard>
  );
};
