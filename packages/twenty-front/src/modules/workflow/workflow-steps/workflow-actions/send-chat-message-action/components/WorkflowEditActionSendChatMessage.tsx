import { useGetToolIndex } from '@/ai/hooks/useGetToolIndex';
import { FormSingleRecordPicker } from '@/object-record/record-field/ui/form-types/components/FormSingleRecordPicker';
import { FormTextFieldInput } from '@/object-record/record-field/ui/form-types/components/FormTextFieldInput';
import { Select } from '@/ui/input/components/Select';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { type WorkflowSendChatMessageAction } from '@/workflow/types/Workflow';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { WorkflowConversationFields } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowConversationFields';
import { WorkflowSendChatMessageToolArguments } from '@/workflow/workflow-steps/workflow-actions/send-chat-message-action/components/WorkflowSendChatMessageToolArguments';
import { WorkflowVariablePicker } from '@/workflow/workflow-variables/components/WorkflowVariablePicker';
import { useEffect, useMemo, useState } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type WorkflowConversation } from 'twenty-shared/workflow';
import { useDebouncedCallback } from 'use-debounce';
import { useLingui } from '@lingui/react/macro';

type SendChatMessageFormData =
  WorkflowSendChatMessageAction['settings']['input'];

type SendChatMessageToolCall = NonNullable<SendChatMessageFormData['toolCall']>;

type WorkflowEditActionSendChatMessageProps = {
  action: WorkflowSendChatMessageAction;
  actionOptions:
    | {
        readonly: true;
      }
    | {
        readonly?: false;
        onActionUpdate: (action: WorkflowSendChatMessageAction) => void;
      };
};

export const WorkflowEditActionSendChatMessage = ({
  action,
  actionOptions,
}: WorkflowEditActionSendChatMessageProps) => {
  const { t } = useLingui();
  const { toolIndex } = useGetToolIndex({ isRefreshedOnMount: true });
  const [formData, setFormData] = useState<SendChatMessageFormData>(
    action.settings.input,
  );

  const saveAction = useDebouncedCallback(
    (nextFormData: SendChatMessageFormData) => {
      if (actionOptions.readonly) {
        return;
      }

      actionOptions.onActionUpdate({
        ...action,
        settings: {
          ...action.settings,
          input: nextFormData,
        },
      });
    },
    1_000,
  );

  useEffect(() => {
    return () => {
      saveAction.flush();
    };
  }, [saveAction]);

  const updateFormData = (nextFormData: SendChatMessageFormData) => {
    setFormData(nextFormData);
    saveAction(nextFormData);
  };

  const handleFieldChange = (
    fieldName:
      | 'workspaceMemberId'
      | 'assigneeWorkspaceMemberId'
      | 'title'
      | 'text',
    value: string,
  ) => {
    updateFormData({ ...formData, [fieldName]: value });
  };

  const handleConversationChange = (conversation: WorkflowConversation) => {
    updateFormData({ ...formData, conversation });
  };

  const handleToolCallChange = (toolCall: SendChatMessageToolCall | null) => {
    updateFormData({ ...formData, toolCall: toolCall ?? undefined });
  };

  const handleToolNameChange = (toolName: string) => {
    // another tool takes other arguments
    handleToolCallChange(toolName === '' ? null : { toolName, arguments: {} });
  };

  const handleToolArgumentsChange = (
    toolArguments: SendChatMessageToolCall['arguments'],
  ) => {
    if (!isDefined(formData.toolCall)) {
      return;
    }

    handleToolCallChange({ ...formData.toolCall, arguments: toolArguments });
  };

  const storedToolName = formData.toolCall?.toolName;
  const toolOptions = useMemo(() => {
    const indexedToolOptions = toolIndex.map((toolIndexEntry) => ({
      label: toolIndexEntry.label,
      value: toolIndexEntry.name,
    }));

    // a saved tool the editor cannot see still runs, so it stays shown rather than reading as none
    const noneOption = { label: t`None, only send the message`, value: '' };

    return isDefined(storedToolName) &&
      !indexedToolOptions.some((option) => option.value === storedToolName)
      ? [
          noneOption,
          ...indexedToolOptions,
          {
            label: t`${storedToolName} (not available to you)`,
            value: storedToolName,
          },
        ]
      : [noneOption, ...indexedToolOptions];
  }, [toolIndex, storedToolName, t]);

  return (
    <>
      <WorkflowStepBody>
        <FormSingleRecordPicker
          label={t`Recipient`}
          objectNameSingulars={[StandardObjectNameSingular.WorkspaceMember]}
          defaultValue={formData.workspaceMemberId}
          onChange={(workspaceMemberId) =>
            handleFieldChange('workspaceMemberId', workspaceMemberId ?? '')
          }
          disabled={actionOptions.readonly}
          testId="workflow-edit-action-send-chat-message-recipient"
          VariablePicker={WorkflowVariablePicker}
        />
        <FormSingleRecordPicker
          label={t`Assignee`}
          objectNameSingulars={[StandardObjectNameSingular.WorkspaceMember]}
          defaultValue={formData.assigneeWorkspaceMemberId}
          onChange={(assigneeWorkspaceMemberId) =>
            handleFieldChange(
              'assigneeWorkspaceMemberId',
              assigneeWorkspaceMemberId ?? '',
            )
          }
          disabled={actionOptions.readonly}
          testId="workflow-edit-action-send-chat-message-assignee"
          VariablePicker={WorkflowVariablePicker}
        />
        <WorkflowConversationFields
          dropdownId={`workflow-send-chat-message-conversation-${action.id}`}
          conversation={formData.conversation}
          defaultScope={doNotTranslate('RUN')}
          readonly={actionOptions.readonly}
          onChange={handleConversationChange}
        />
        <FormTextFieldInput
          label={t`Conversation title`}
          placeholder={t`Defaults to the step name`}
          readonly={actionOptions.readonly}
          defaultValue={formData.title}
          onChange={(value) => handleFieldChange('title', value)}
          VariablePicker={WorkflowVariablePicker}
        />
        <FormTextFieldInput
          label={t`Message`}
          placeholder={t`Enter the message to post`}
          multiline
          readonly={actionOptions.readonly}
          defaultValue={formData.text}
          onChange={(value) => handleFieldChange('text', value)}
          VariablePicker={WorkflowVariablePicker}
        />
        <Select
          dropdownId={`workflow-send-chat-message-tool-${action.id}`}
          label={t`Action to approve`}
          fullWidth
          disabled={actionOptions.readonly}
          value={formData.toolCall?.toolName ?? ''}
          options={toolOptions}
          onChange={handleToolNameChange}
          withSearchInput
          dropdownSideOffset={4}
          dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
        />
        {isDefined(formData.toolCall) && (
          <WorkflowSendChatMessageToolArguments
            key={formData.toolCall.toolName}
            toolName={formData.toolCall.toolName}
            toolArguments={formData.toolCall.arguments}
            readonly={actionOptions.readonly}
            onChange={handleToolArgumentsChange}
          />
        )}
      </WorkflowStepBody>
      {!actionOptions.readonly && <WorkflowStepFooter stepId={action.id} />}
    </>
  );
};
