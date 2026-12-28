import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useId, useState } from 'react';
import { type ProposedToolCall } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { IconTool } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { Button } from 'twenty-ui/primitives/input';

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

  const store = useStore();
  const [editedArguments, setEditedArguments] = useState<Record<
    string,
    unknown
  > | null>(
    () =>
      store.get(
        aiChatToolCallEditedArgumentsFamilyState.atomFamily({ toolCallId }),
      ) ?? proposal.arguments,
  );

  const { template } = proposal;
  const { objectNameSingular, recordId } =
    getProposedToolCallRecordTarget(proposal);

  const isDestructiveRecordCall =
    template === 'recordDelete' ||
    (template === 'generic' &&
      isDefined(objectNameSingular) &&
      (proposal.toolName.startsWith('delete_many_') ||
        proposal.toolName.startsWith('destroy_many_') ||
        (proposal.toolName.startsWith('merge_many_') &&
          proposal.arguments.dryRun !== true)));
  const toolArguments = isDestructiveRecordCall
    ? proposal.arguments
    : editedArguments;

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

  const handleRecordFieldChange = (fieldName: string, value: unknown) => {
    setEditedArguments((previousArguments) => ({
      ...previousArguments,
      [fieldName]: value,
    }));
  };

  const getHint = () => {
    if (template === 'recordDelete') {
      return [
        proposal.summary,
        t`It moves to Deleted, where you can restore it`,
      ].join(' ');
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
    template !== 'generic' ||
    isDestructiveRecordCall ||
    isDefined(actionToolApproveLabel);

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
            variant={isDestructiveRecordCall ? 'outline' : 'solid'}
            color={isDestructiveRecordCall ? 'danger' : 'accent'}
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
          readonly={isAnswering || isDestructiveRecordCall}
          onChange={setEditedArguments}
        />
      )}
    </AiChatToolCallApprovalCardLayout>
  );

  if (
    template !== 'generic' ||
    isDestructiveRecordCall ||
    !isDefined(toolFrontComponentId)
  ) {
    return card;
  }

  return (
    <AiChatToolCallApprovalFrontComponent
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
