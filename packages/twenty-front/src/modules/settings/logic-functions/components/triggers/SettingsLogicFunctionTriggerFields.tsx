import { SettingsLogicFunctionCronTriggerFields } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionCronTriggerFields';
import { SettingsLogicFunctionDatabaseEventTriggerFields } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionDatabaseEventTriggerFields';
import { SettingsLogicFunctionHttpTriggerFields } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionHttpTriggerFields';
import { useTriggerSettingsDraft } from '@/triggers/hooks/useTriggerSettingsDraft';
import { type Trigger } from '@/triggers/types/Trigger';

type SettingsLogicFunctionTriggerFieldsProps = {
  trigger: Trigger;
  onRemove: () => void;
  readonly: boolean;
};

export const SettingsLogicFunctionTriggerFields = ({
  trigger,
  onRemove,
  readonly,
}: SettingsLogicFunctionTriggerFieldsProps) => {
  const { settings, updateSettings } = useTriggerSettingsDraft({
    triggerId: trigger.id,
    savedSettings: trigger.settings,
  });

  switch (settings.__typename) {
    case 'TriggerCronSettings':
      return (
        <SettingsLogicFunctionCronTriggerFields
          triggerId={trigger.id}
          settings={settings}
          onChange={updateSettings}
          readonly={readonly}
        />
      );
    case 'TriggerDatabaseEventSettings':
      return (
        <SettingsLogicFunctionDatabaseEventTriggerFields
          triggerId={trigger.id}
          settings={settings}
          onChange={updateSettings}
          onRemove={onRemove}
          readonly={readonly}
        />
      );
    case 'TriggerRouteSettings':
      return (
        <SettingsLogicFunctionHttpTriggerFields
          triggerId={trigger.id}
          settings={settings}
          onChange={updateSettings}
          readonly={readonly}
        />
      );
    default:
      return null;
  }
};
