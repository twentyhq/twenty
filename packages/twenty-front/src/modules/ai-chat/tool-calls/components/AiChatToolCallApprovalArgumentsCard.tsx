import { useLingui } from '@lingui/react/macro';
import { useId, useState } from 'react';
import { type ProposedToolCall } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { IconTool } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { Button } from 'twenty-ui/primitives/input';
import { type JsonValue } from 'type-fest';

import { ACTION_TOOL_APPROVE_LABELS } from '@/ai/constants/ActionToolApproveLabels';
import { AiChatToolCallApprovalArgumentsEditor } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalArgumentsEditor';
import { AiChatToolCallApprovalCardLayout } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalCardLayout';
import { AiChatToolCallApprovalRecord } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecord';
import { AiChatToolCallApprovalRecordChanges } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecordChanges';
import { AiChatToolCallApprovalRecordCreateFields } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecordCreateFields';
import { AiChatToolCallApprovalFrontComponent } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalFrontComponent';
import { useAnswerToolCallApproval } from '@/ai-chat/tool-calls/hooks/useAnswerToolCallApproval';
import { getProposedToolCallRecordTarget } from '@/ai-chat/tool-calls/utils/getProposedToolCallRecordTarget';
import { useFrontComponentIdByToolName } from '@/ai-chat/tool-calls/hooks/useFrontComponentIdByToolName';
import { useIsAnyRecordCreateFieldInputInError } from '@/ai-chat/tool-calls/hooks/useIsAnyRecordCreateFieldInputInError';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { aiChatToolCallEditedArgumentsFamilyState } from '@/ai-chat/tool-calls/states/aiChatToolCallEditedArgumentsFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

type AiChatToolCallApprovalArgumentsCardProps = {
  toolCallId: string;
  proposal: ProposedToolCall;
};

export const AiChatToolCallApprovalArgumentsCard = ({
  toolCallId,
  proposal,
}: AiChatToolCallApprovalArgumentsCardProps) => {
  const { t, i18n } = useLingui();
  const approval = useAnswerToolCallApproval({ toolCallId, proposal });
  const { pendingResponse, isAnswering, approve, reject } = approval;

  const aiChatToolCallEditedArguments = useAtomFamilyStateValue(
    aiChatToolCallEditedArgumentsFamilyState,
    { toolCallId },
  );
  const [toolArguments, setToolArguments] = useState<Record<
    string,
    unknown
  > | null>(aiChatToolCallEditedArguments ?? proposal.arguments);

  const { template } = proposal;
  const { objectNameSingular, recordId } =
    getProposedToolCallRecordTarget(proposal);

  const toolFrontComponentId = useFrontComponentIdByToolName().get(
    proposal.toolName,
  );

  const recordCreateFormInstanceId = useId();

  const isAnyRecordCreateFieldInputInError =
    useIsAnyRecordCreateFieldInputInError({
      formInstanceId: recordCreateFormInstanceId,
      objectNameSingular,
    });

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

  // generic labels can be raw identifiers (MCP, app tools), so only known actions name the button
  const actionToolApproveLabel =
    template === 'generic'
      ? ACTION_TOOL_APPROVE_LABELS[proposal.toolName]
      : undefined;
  const isActionNamed =
    template !== 'generic' || isDefined(actionToolApproveLabel);

  const getApproveLabel = () => {
    if (isDefined(actionToolApproveLabel)) {
      return i18n._(actionToolApproveLabel);
    }

    return isActionNamed ? proposal.toolLabel : t`Approve`;
  };

  const getRejectLabel = () => {
    if (template === 'recordDelete') {
      return t`Keep it`;
    }

    return isActionNamed ? t`Skip` : t`Reject`;
  };

  const isRecordUpdate =
    template === 'recordUpdate' &&
    isDefined(objectNameSingular) &&
    isDefined(recordId);
  const hasRecordFields =
    isDefined(objectNameSingular) &&
    (template === 'recordCreate' ||
      (template === 'recordUpdate' && !isRecordUpdate));

  const card = (
    <AiChatToolCallApprovalCardLayout
      title={isRecordUpdate ? t`Update` : proposal.toolLabel}
      record={isRecordUpdate ? { objectNameSingular, recordId } : undefined}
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
            {getRejectLabel()}
          </Button>
          <Button
            size="sm"
            variant="solid"
            color={template === 'recordDelete' ? 'danger' : 'accent'}
            disabled={isAnswering || !isDefined(toolArguments)}
            loading={pendingResponse?.decision === 'approve'}
            onClick={() => {
              if (
                hasRecordFields &&
                isDefined(toolArguments) &&
                isAnyRecordCreateFieldInputInError(toolArguments)
              ) {
                return;
              }

              if (isDefined(toolArguments)) {
                approve({ arguments: toolArguments });
              }
            }}
          >
            {getApproveLabel()}
          </Button>
        </>
      }
    >
      {isRecordUpdate && (
        <AiChatToolCallApprovalRecordChanges
          toolCallId={toolCallId}
          objectNameSingular={objectNameSingular}
          values={toolArguments ?? proposal.arguments}
          currentValues={proposal.currentValues}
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
        <AiChatToolCallApprovalRecordCreateFields
          formInstanceId={recordCreateFormInstanceId}
          objectNameSingular={objectNameSingular}
          values={toolArguments ?? proposal.arguments}
          readonly={isAnswering}
          onChange={handleRecordFieldChange}
        />
      )}
      {template === 'generic' && (
        <AiChatToolCallApprovalArgumentsEditor
          defaultArguments={proposal.arguments}
          readonly={isAnswering}
          onChange={setToolArguments}
        />
      )}
    </AiChatToolCallApprovalCardLayout>
  );

  if (template !== 'generic' || !isDefined(toolFrontComponentId)) {
    return card;
  }

  return (
    <AiChatToolCallApprovalFrontComponent
      title={proposal.toolLabel}
      Icon={TitleIcon}
      frontComponentId={toolFrontComponentId}
      toolCall={{
        toolCallId,
        toolName: proposal.toolName,
        status: isAnswering ? 'approval-responded' : 'approval-requested',
        input: proposal.arguments,
      }}
      onToolCallApprovalAnswer={(response) =>
        response.decision === 'approve'
          ? approve({ arguments: response.arguments })
          : reject()
      }
      fallback={card}
    />
  );
};
