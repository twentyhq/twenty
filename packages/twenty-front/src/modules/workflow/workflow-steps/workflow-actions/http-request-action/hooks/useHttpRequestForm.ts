import { type WorkflowActionEditorProps } from '@/workflow/workflow-steps/workflow-actions/types/WorkflowActionEditorProps';
import { useDebouncedActionSettingsSave } from '@/workflow/workflow-steps/workflow-actions/hooks/useDebouncedActionSettingsSave';
import { type WorkflowHttpRequestAction } from '@/workflow/types/Workflow';
import { isMethodWithBody } from '@/workflow/workflow-steps/workflow-actions/http-request-action/utils/isMethodWithBody';
import { useState } from 'react';
import {
  type HttpRequestBody,
  type HttpRequestFormData,
} from '@/workflow/workflow-steps/workflow-actions/http-request-action/constants/HttpRequest';

export const useHttpRequestForm = ({
  action,
  actionOptions,
}: WorkflowActionEditorProps<WorkflowHttpRequestAction>) => {
  const [formData, setFormData] = useState<HttpRequestFormData>({
    url: action.settings.input.url,
    method: action.settings.input.method,
    headers: action.settings.input.headers || {},
    body: action.settings.input.body,
  });

  const saveSettings = useDebouncedActionSettingsSave({
    action,
    actionOptions,
    delay: 500,
  });

  const handleFieldChange = (
    field: keyof HttpRequestFormData,
    value: string | HttpRequestBody | undefined,
  ) => {
    let newFormData = { ...formData, [field]: value };

    if (field === 'method' && !isMethodWithBody(value as string)) {
      const headersCopy = { ...formData.headers };
      delete headersCopy?.['content-type'];
      newFormData = { ...newFormData, body: undefined, headers: headersCopy };
    } else if (
      field === 'headers' &&
      typeof value === 'object' &&
      formData.headers?.['content-type'] !== value?.['content-type']
    ) {
      newFormData = { ...newFormData, body: undefined };
    }
    setFormData(newFormData);
    saveSettings({ input: newFormData });
  };
  return {
    formData,
    handleFieldChange,
  };
};
