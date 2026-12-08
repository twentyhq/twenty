import { styled } from '@linaria/react';
import { isString } from '@sniptt/guards';
import { capitalize, isDefined } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { AiChatApprovalRecordReview } from '@/ai-chat/tool-calls/components/AiChatApprovalRecordReview';
import { AiChatApprovalEmptyValue } from '@/ai-chat/tool-calls/components/AiChatApprovalEmptyValue';
import { AiChatToolCallApprovalFieldDisplay } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalFieldDisplay';
import { AiChatToolCallApprovalRecord } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecord';
import { UpsertRecordsInStoreEffect } from '@/object-record/record-store/components/UpsertRecordsInStoreEffect';
import { AI_CHAT_RECORD_APPROVAL_REVIEW_COLUMN_WIDTH } from '@/ai-chat/tool-calls/constants/AiChatRecordApprovalReviewColumnWidth';
import { useToolCallApprovalFieldDefinitions } from '@/ai-chat/tool-calls/hooks/useToolCallApprovalFieldDefinitions';
import { type AiChatPendingRecordApproval } from '@/ai-chat/tool-calls/types/AiChatPendingRecordApproval';
import { isAiChatRecordApprovalArgumentUnchanged } from '@/ai-chat/tool-calls/utils/isAiChatRecordApprovalArgumentUnchanged';
import { isFieldRelationManyToOne } from '@/object-record/record-field/ui/types/guards/isFieldRelationManyToOne';
import { isFieldValueEmpty } from '@/object-record/record-field/ui/utils/isFieldValueEmpty';

const RECORD_COLUMN_ID = 'id';

const StyledRawValue = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  overflow: hidden;
  text-overflow: ellipsis;
`;

type AiChatRecordApprovalReviewProps = {
  objectNameSingular: string;
  operation: 'create' | 'update' | 'delete';
  label: string;
  recordApprovals: AiChatPendingRecordApproval[];
  selectedToolCallIds: string[];
  onSelectedToolCallIdsChange: (toolCallIds: string[]) => void;
  disabled: boolean;
};

export const AiChatRecordApprovalReview = ({
  objectNameSingular,
  operation,
  label,
  recordApprovals,
  selectedToolCallIds,
  onSelectedToolCallIdsChange,
  disabled,
}: AiChatRecordApprovalReviewProps) => {
  const theme = useTheme();
  const { getIcon } = useIcons();
  const { objectMetadataItem, fieldDefinitionsByArgumentName } =
    useToolCallApprovalFieldDefinitions(objectNameSingular);

  const argumentNames = [
    ...new Set(
      recordApprovals.flatMap(({ proposal }) =>
        Object.keys(proposal.arguments),
      ),
    ),
  ].filter(
    (argumentName) =>
      argumentName !== RECORD_COLUMN_ID &&
      recordApprovals.some(
        ({ proposal }) =>
          argumentName in proposal.arguments &&
          !isAiChatRecordApprovalArgumentUnchanged({ proposal, argumentName }),
      ),
  );

  const columnIds =
    operation === 'create'
      ? argumentNames
      : [RECORD_COLUMN_ID, ...argumentNames];

  const columns = columnIds.map((columnId) => {
    const fieldDefinition = fieldDefinitionsByArgumentName.get(columnId);
    const isRecordColumn = columnId === RECORD_COLUMN_ID;
    const iconName = isRecordColumn
      ? objectMetadataItem.icon
      : fieldDefinition?.iconName;
    const Icon = getIcon(iconName);

    return {
      id: columnId,
      label:
        (isRecordColumn
          ? objectMetadataItem.labelSingular
          : fieldDefinition?.label) ?? columnId,
      icon: isDefined(iconName) ? (
        <Icon size={theme.icon.size.sm} />
      ) : undefined,
      width: AI_CHAT_RECORD_APPROVAL_REVIEW_COLUMN_WIDTH,
    };
  });

  return (
    <>
      <UpsertRecordsInStoreEffect
        records={recordApprovals.map(({ toolCallId, proposal }) => ({
          ...proposal.arguments,
          id: toolCallId,
          __typename: capitalize(objectNameSingular),
        }))}
      />
      <AiChatApprovalRecordReview
        label={label}
        operation={operation}
        columns={columns}
        records={recordApprovals.map(({ toolCallId, proposal }) => ({
          id: toolCallId,
          label: proposal.summary,
        }))}
        selectedRecordIds={selectedToolCallIds}
        onSelectedRecordIdsChange={onSelectedToolCallIdsChange}
        disabled={disabled}
        renderCell={({ recordId: toolCallId, columnId }) => {
          const proposal = recordApprovals.find(
            (recordApproval) => recordApproval.toolCallId === toolCallId,
          )?.proposal;

          if (!isDefined(proposal)) {
            return { value: null };
          }

          const proposedRecordId =
            proposal.template === 'recordCreate'
              ? undefined
              : proposal.recordId;

          if (columnId === RECORD_COLUMN_ID) {
            return {
              value: isDefined(proposedRecordId) ? (
                <AiChatToolCallApprovalRecord
                  objectNameSingular={objectNameSingular}
                  recordId={proposedRecordId}
                />
              ) : null,
            };
          }

          if (!(columnId in proposal.arguments)) {
            return { value: null };
          }

          const fieldDefinition = fieldDefinitionsByArgumentName.get(columnId);
          const value = proposal.arguments[columnId];

          if (
            !isDefined(fieldDefinition) ||
            isFieldRelationManyToOne(fieldDefinition)
          ) {
            return {
              value: (
                <StyledRawValue>
                  {isString(value) ? value : JSON.stringify(value)}
                </StyledRawValue>
              ),
            };
          }

          const isPreviousValueEmpty =
            proposal.template === 'recordUpdate' &&
            isFieldValueEmpty({
              fieldDefinition,
              fieldValue: proposal.currentValues?.[columnId],
            });

          return {
            value: isDefined(value) ? (
              <AiChatToolCallApprovalFieldDisplay
                objectNameSingular={objectNameSingular}
                recordId={toolCallId}
                fieldDefinition={fieldDefinition}
              />
            ) : (
              <AiChatApprovalEmptyValue />
            ),
            previousValue: !isDefined(
              proposedRecordId,
            ) ? undefined : isPreviousValueEmpty ? (
              <AiChatApprovalEmptyValue />
            ) : (
              <AiChatToolCallApprovalFieldDisplay
                objectNameSingular={objectNameSingular}
                recordId={proposedRecordId}
                fieldDefinition={fieldDefinition}
              />
            ),
            isPreviousValueEmpty,
            isChanged:
              isDefined(proposedRecordId) &&
              !isAiChatRecordApprovalArgumentUnchanged({
                proposal,
                argumentName: columnId,
              }),
          };
        }}
      />
    </>
  );
};
