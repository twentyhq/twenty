import { type WorkflowAction } from '@/workflow/types/Workflow';
import { type WorkflowActionEditorProps } from '@/workflow/workflow-steps/workflow-actions/types/WorkflowActionEditorProps';
import { useEffect } from 'react';
import { useDebouncedCallback } from 'use-debounce';

export const useDebouncedActionSettingsSave = <TAction extends WorkflowAction>({
  action,
  actionOptions,
  delay = 1_000,
}: WorkflowActionEditorProps<TAction> & { delay?: number }) => {
  const saveSettings = useDebouncedCallback(
    (updatedSettings: Partial<TAction['settings']>) => {
      if (actionOptions.readonly === true) {
        return;
      }

      actionOptions.onActionUpdate({
        ...action,
        settings: { ...action.settings, ...updatedSettings },
      });
    },
    delay,
  );

  useEffect(() => {
    return () => {
      saveSettings.flush();
    };
  }, [saveSettings]);

  return saveSettings;
};
