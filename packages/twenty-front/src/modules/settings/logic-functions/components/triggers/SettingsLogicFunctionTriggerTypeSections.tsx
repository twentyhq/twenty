import { SettingsLogicFunctionTriggerFields } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionTriggerFields';
import { SettingsLogicFunctionTriggerSection } from '@/settings/logic-functions/components/triggers/SettingsLogicFunctionTriggerSection';
import { usePersistTrigger } from '@/triggers/hooks/usePersistTrigger';
import { type Trigger } from '@/triggers/types/Trigger';
import { type TriggerSettings } from '@/triggers/types/TriggerSettings';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { type TriggerType } from '~/generated-metadata/graphql';

type SettingsLogicFunctionTriggerTypeSectionsProps = {
  logicFunctionId: string;
  type: TriggerType;
  title: string;
  description: string;
  triggers: Trigger[];
  defaultSettings: TriggerSettings;
  readonly: boolean;
};

export const SettingsLogicFunctionTriggerTypeSections = ({
  logicFunctionId,
  type,
  title,
  description,
  triggers,
  defaultSettings,
  readonly,
}: SettingsLogicFunctionTriggerTypeSectionsProps) => {
  const { createTrigger, deleteTrigger, isPersistingTriggerList } =
    usePersistTrigger();

  const triggersOfType = triggers.filter((trigger) => trigger.type === type);

  if (!isNonEmptyArray(triggersOfType)) {
    return (
      <SettingsLogicFunctionTriggerSection
        title={title}
        description={description}
        enabled={false}
        disabled={isPersistingTriggerList}
        onEnabledChange={() =>
          createTrigger({
            targetId: { logicFunctionId },
            type,
            settings: defaultSettings,
          })
        }
        readonly={readonly}
      />
    );
  }

  return triggersOfType.map((trigger) => (
    <SettingsLogicFunctionTriggerSection
      key={trigger.id}
      title={title}
      description={description}
      enabled
      disabled={isPersistingTriggerList}
      onEnabledChange={() => deleteTrigger(trigger.id)}
      readonly={readonly}
    >
      <SettingsLogicFunctionTriggerFields
        trigger={trigger}
        onRemove={() => deleteTrigger(trigger.id)}
        readonly={readonly}
      />
    </SettingsLogicFunctionTriggerSection>
  ));
};
