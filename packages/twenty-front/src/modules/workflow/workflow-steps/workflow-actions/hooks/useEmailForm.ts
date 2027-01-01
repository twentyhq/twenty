import { type WorkflowActionEditorProps } from '@/workflow/workflow-steps/workflow-actions/types/WorkflowActionEditorProps';
import { useDebouncedActionSettingsSave } from '@/workflow/workflow-steps/workflow-actions/hooks/useDebouncedActionSettingsSave';
import { useState } from 'react';
import { serializePlainTextAsAdvancedTextEditorDocument } from '@/advanced-text-editor/utils/serializePlainTextAsAdvancedTextEditorDocument';
import { type EmailFormData } from '@/workflow/types/EmailFormData';
import { type WorkflowEmailAction } from '@/workflow/types/WorkflowEmailAction';
import { type JsonValue } from 'type-fest';

export const useEmailForm = ({
  action,
  actionOptions,
}: WorkflowActionEditorProps<WorkflowEmailAction>) => {
  const [formData, setFormData] = useState<EmailFormData>(() => {
    const inputRecipients = action.settings.input.recipients;

    return {
      connectedAccountId: action.settings.input.connectedAccountId,
      fromHandle: action.settings.input.fromHandle ?? '',
      recipients: {
        to: inputRecipients?.to ?? '',
        cc: inputRecipients?.cc ?? '',
        bcc: inputRecipients?.bcc ?? '',
      },
      subject: action.settings.input.subject ?? '',
      body:
        action.settings.input.body ??
        serializePlainTextAsAdvancedTextEditorDocument(''),
      files: action.settings.input.files ?? [],
      inReplyTo: action.settings.input.inReplyTo ?? '',
    };
  });

  const saveSettings = useDebouncedActionSettingsSave({
    action,
    actionOptions,
  });

  const applyFormData = (newFormData: EmailFormData) => {
    setFormData(newFormData);
    saveSettings({ input: newFormData });
  };

  const handleFieldsChange = (updatedFields: Partial<EmailFormData>) => {
    applyFormData({ ...formData, ...updatedFields });
  };

  const handleFieldChange = (
    fieldName: keyof EmailFormData,
    updatedValue: JsonValue,
  ) => {
    applyFormData({ ...formData, [fieldName]: updatedValue });
  };

  return {
    formData,
    handleFieldChange,
    handleFieldsChange,
  };
};
