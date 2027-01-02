import { type WorkflowActionEditorProps } from '@/workflow/workflow-steps/workflow-actions/types/WorkflowActionEditorProps';
import { useDebouncedActionSettingsSave } from '@/workflow/workflow-steps/workflow-actions/hooks/useDebouncedActionSettingsSave';
import { type WorkflowClassifyAction } from '@/workflow/types/Workflow';
import { useState } from 'react';

export type WorkflowClassifyInput = WorkflowClassifyAction['settings']['input'];

export const useClassifyForm = ({
  action,
  actionOptions,
}: WorkflowActionEditorProps<WorkflowClassifyAction>) => {
  const [input, setInput] = useState<WorkflowClassifyInput>(
    action.settings.input,
  );

  const readonly = actionOptions.readonly ?? false;

  const saveSettings = useDebouncedActionSettingsSave({
    action,
    actionOptions,
    delay: 500,
  });

  const updateInput = (update: Partial<WorkflowClassifyInput>) => {
    if (readonly) {
      return;
    }

    const updatedInput = { ...input, ...update };

    setInput(updatedInput);
    saveSettings({ input: updatedInput });
  };

  return { input, updateInput, readonly };
};
