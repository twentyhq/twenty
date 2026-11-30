import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { type ProposedToolCall } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { IconTool } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { type JsonValue } from 'type-fest';

import { AiChatToolCallApprovalCardLayout } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalCardLayout';
import { AiChatToolCallApprovalGenericArguments } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalGenericArguments';
import { AiChatToolCallApprovalRecord } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecord';
import { AiChatToolCallApprovalRecordChanges } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecordChanges';
import { AiChatToolCallApprovalRecordFields } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecordFields';
import { useAnswerToolCallApproval } from '@/ai-chat/tool-calls/hooks/useAnswerToolCallApproval';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';

const StyledRecordUpdateTitle = styled.span`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

type AiChatToolCallApprovalArgumentsCardProps = {
  toolCallId: string;
  proposal: ProposedToolCall;
};

export const AiChatToolCallApprovalArgumentsCard = ({
  toolCallId,
  proposal,
}: AiChatToolCallApprovalArgumentsCardProps) => {
  const { t } = useLingui();
  const approval = useAnswerToolCallApproval({ toolCallId, proposal });
  const { pendingResponse, isAnswering, approve, reject } = approval;

  const [toolArguments, setToolArguments] = useState<Record<
    string,
    unknown
  > | null>(proposal.arguments);

  const { template, objectNameSingular, recordId } = proposal;

  const { getIcon } = useIcons();
  const { objectMetadataItems } = useObjectMetadataItems();
  const objectIconName = objectMetadataItems.find(
    (objectMetadataItem) =>
      objectMetadataItem.nameSingular === objectNameSingular,
  )?.icon;
  const TitleIcon = isDefined(objectIconName)
    ? getIcon(objectIconName)
    : IconTool;

  const handleRecordFieldChange = (fieldName: string, value: JsonValue) => {
    setToolArguments((previousArguments) => ({
      ...previousArguments,
      [fieldName]: value,
    }));
  };

  const getHint = () => {
    if (template === 'recordDelete') {
      return t`It moves to Deleted, where you can restore it`;
    }

    if (template === 'generic') {
      return proposal.summary;
    }

    return undefined;
  };

  const approveLabel =
    proposal.toolLabel === proposal.toolName ? t`Run` : proposal.toolLabel;

  const isRecordUpdate =
    template === 'recordUpdate' &&
    isDefined(objectNameSingular) &&
    isDefined(recordId);
  const hasRecordFields =
    isDefined(objectNameSingular) &&
    (template === 'recordCreate' ||
      (template === 'recordUpdate' && !isRecordUpdate));

  return (
    <AiChatToolCallApprovalCardLayout
      title={
        isRecordUpdate ? (
          <StyledRecordUpdateTitle>
            {t`Update`}
            <AiChatToolCallApprovalRecord
              objectNameSingular={objectNameSingular}
              recordId={recordId}
            />
          </StyledRecordUpdateTitle>
        ) : (
          proposal.toolLabel
        )
      }
      Icon={TitleIcon}
      hint={getHint()}
      actions={
        <>
          <Button
            size="sm"
            disabled={isAnswering}
            loading={pendingResponse?.decision === 'reject'}
            onClick={reject}
          >
            {template === 'recordDelete' ? t`Keep it` : t`Skip`}
          </Button>
          <Button
            size="sm"
            variant="solid"
            color={template === 'recordDelete' ? 'danger' : 'accent'}
            disabled={isAnswering || !isDefined(toolArguments)}
            loading={pendingResponse?.decision === 'approve'}
            onClick={() => {
              if (isDefined(toolArguments)) {
                approve({ arguments: toolArguments });
              }
            }}
          >
            {approveLabel}
          </Button>
        </>
      }
    >
      {isRecordUpdate && (
        <AiChatToolCallApprovalRecordChanges
          toolCallId={toolCallId}
          objectNameSingular={objectNameSingular}
          recordId={recordId}
          values={toolArguments ?? proposal.arguments}
          readonly={isAnswering}
          onChange={handleRecordFieldChange}
        />
      )}
      {!isRecordUpdate &&
        isDefined(objectNameSingular) &&
        isDefined(recordId) && (
          <AiChatToolCallApprovalRecord
            objectNameSingular={objectNameSingular}
            recordId={recordId}
          />
        )}
      {hasRecordFields && (
        <AiChatToolCallApprovalRecordFields
          objectNameSingular={objectNameSingular}
          values={toolArguments ?? proposal.arguments}
          recordId={recordId}
          readonly={isAnswering}
          onChange={handleRecordFieldChange}
        />
      )}
      {template === 'generic' && (
        <AiChatToolCallApprovalGenericArguments
          toolCallId={toolCallId}
          toolName={proposal.toolName}
          toolArguments={toolArguments ?? proposal.arguments}
          status={isAnswering ? 'approval-responded' : 'approval-requested'}
          readonly={isAnswering}
          onArgumentsChange={setToolArguments}
        />
      )}
    </AiChatToolCallApprovalCardLayout>
  );
};
