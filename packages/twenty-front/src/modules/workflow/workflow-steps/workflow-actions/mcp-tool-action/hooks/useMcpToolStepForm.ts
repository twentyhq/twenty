import { type WorkflowActionEditorProps } from '@/workflow/workflow-steps/workflow-actions/types/WorkflowActionEditorProps';
import { useDebouncedActionSettingsSave } from '@/workflow/workflow-steps/workflow-actions/hooks/useDebouncedActionSettingsSave';
import { type WorkflowMcpToolAction } from '@/workflow/types/Workflow';
import { useRef, useState } from 'react';

type McpToolStepSettings = WorkflowMcpToolAction['settings'];

export const useMcpToolStepForm = ({
  action,
  actionOptions,
}: WorkflowActionEditorProps<WorkflowMcpToolAction>) => {
  const [settings, setSettings] = useState(action.settings);
  // oxlint-disable-next-line twenty/no-state-useref
  const latestSettingsRef = useRef(action.settings);

  const saveSettings = useDebouncedActionSettingsSave({
    action,
    actionOptions,
    delay: 500,
  });

  const updateSettings = (settingsUpdate: Partial<McpToolStepSettings>) => {
    const updatedSettings = {
      ...latestSettingsRef.current,
      ...settingsUpdate,
    };

    latestSettingsRef.current = updatedSettings;
    setSettings(updatedSettings);
    saveSettings(updatedSettings);
  };

  return { settings, updateSettings, flushPendingSave: saveSettings.flush };
};
