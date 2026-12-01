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
import { AiChatToolCallApprovalArgumentsEditor } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalArgumentsEditor';
import { AiChatToolCallApprovalRecord } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecord';
import { AiChatToolCallApprovalRecordChanges } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecordChanges';
import { getProposedToolCallLabel } from '@/ai-chat/tool-calls/utils/getProposedToolCallLabel';
import { readEmailDraftFromToolArguments } from '@/ai-chat/tool-calls/utils/readEmailDraftFromToolArguments';

const StyledNote = styled.div<{ isError: boolean }>`
  border-top: 1px solid ${themeCssVariables.border.color.light};
  color: ${({ isError }) =>
    isError
      ? themeCssVariables.font.color.danger
      : themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  overflow-wrap: anywhere;
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[1]} 0;
`;

const StyledDecision = styled.div`
  color: ${themeCssVariables.font.color.primary};
  font-weight: ${themeCssVariables.font.weight.medium};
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
  const { template, objectNameSingular, recordId } = proposal;

  const isEmail = template === 'email';
  const hasRecordFields =
    (template === 'recordCreate' || template === 'recordUpdate') &&
    isDefined(objectNameSingular);
  const isDeletedRecord = template === 'recordDelete' && status === 'approved';

  const getDecisionLabel = () => {
    if (status === 'rejected') {
      return t`Rejected`;
    }

    // failed and conflict calls were approved, then stopped before or while running
    if (status === 'approved' || status === 'failed' || status === 'conflict') {
      return t`Approved`;
    }

    return undefined;
  };

  const decisionLabel = getDecisionLabel();

  return (
    <ApprovalCard
      title={getProposedToolCallLabel(proposal)}
      icon={isEmail ? <IconMail size={theme.icon.size.md} /> : undefined}
      description={
        isEmail ? undefined : <TextWithChatReferences text={proposal.summary} />
      }
      contentVariant={isEmail ? 'plain' : 'boxed'}
      outcome={
        <>
          {(isDefined(decisionLabel) || isNonEmptyString(feedback)) && (
            <StyledNote isError={false}>
              {isDefined(decisionLabel) && (
                <StyledDecision>{decisionLabel}</StyledDecision>
              )}
              {isNonEmptyString(feedback) && (
                <div>{t`Feedback: ${feedback}`}</div>
              )}
            </StyledNote>
          )}
          {isNonEmptyString(outcomeError) && (
            <StyledNote isError>{outcomeError}</StyledNote>
          )}
        </>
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
        <AiChatToolCallApprovalArgumentsEditor
          defaultArguments={proposal.arguments}
          readonly
          onChange={() => {}}
        />
      )}
    </ApprovalCard>
  );
};
