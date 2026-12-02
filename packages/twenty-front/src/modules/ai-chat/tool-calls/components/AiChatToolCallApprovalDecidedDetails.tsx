import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  type ProposeToolCallToolResult,
  type ProposeToolCallToolStatus,
} from 'twenty-shared/ai';
import { type FrontComponentToolCallStatus } from 'twenty-sdk/front-component';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { IconMail } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { AiChatApprovalEmailReview } from '@/ai-chat/tool-calls/components/AiChatApprovalEmailReview';
import { AiChatToolCallApprovalGenericArguments } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalGenericArguments';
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
`;

const FRONT_COMPONENT_STATUS_BY_APPROVAL_STATUS: Record<
  ProposeToolCallToolStatus,
  FrontComponentToolCallStatus
> = {
  pending: 'approval-requested',
  queued: 'approval-responded',
  running: 'approval-responded',
  approved: 'output-available',
  rejected: 'output-denied',
  failed: 'output-error',
  conflict: 'output-denied',
  skipped: 'output-denied',
};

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

  const hasOutcome =
    isNonEmptyString(feedback) || isNonEmptyString(outcomeError);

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
        <AiChatApprovalEmailReview
          draft={readEmailDraftFromToolArguments(proposal.arguments)}
          onDraftChange={() => {}}
          disabled
        />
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
          readonly
        />
      )}
      {!isEmail && !hasRecordFields && template !== 'recordDelete' && (
        <AiChatToolCallApprovalGenericArguments
          toolCallId={toolCallId}
          toolName={proposal.toolName}
          toolArguments={proposal.arguments}
          status={FRONT_COMPONENT_STATUS_BY_APPROVAL_STATUS[status]}
          readonly
          output={isPlainObject(result.output) ? result.output : undefined}
          errorText={error}
        />
      )}
    </ApprovalCard>
  );
};
