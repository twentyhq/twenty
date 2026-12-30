import { CoreAgentTriggerForm } from '@/object-core/agents/components/CoreAgentTriggerForm';
import { useTriggerSettingsDraft } from '@/triggers/hooks/useTriggerSettingsDraft';
import { type Trigger } from '@/triggers/types/Trigger';

type CoreAgentTriggerEditorProps = {
  trigger: Trigger;
  isReadOnly: boolean;
};

export const CoreAgentTriggerEditor = ({
  trigger,
  isReadOnly,
}: CoreAgentTriggerEditorProps) => {
  const { settings, updateSettings } = useTriggerSettingsDraft({
    triggerId: trigger.id,
    savedSettings: trigger.settings,
  });

  return (
    <CoreAgentTriggerForm
      triggerId={trigger.id}
      settings={settings}
      isReadOnly={isReadOnly}
      onSettingsChange={updateSettings}
    />
  );
};
