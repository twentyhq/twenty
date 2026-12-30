import { useIcons } from 'twenty-ui/icon/provider';

import { useUpdateSidePanelPageInfo } from '@/side-panel/hooks/useUpdateSidePanelPageInfo';
import { TriggerForm } from '@/triggers/components/TriggerForm';
import { useTriggerSettingsDraft } from '@/triggers/hooks/useTriggerSettingsDraft';
import { type Trigger } from '@/triggers/types/Trigger';
import { type TriggerSettings } from '@/triggers/types/TriggerSettings';
import { type TriggerTargetId } from '@/triggers/types/TriggerTargetId';
import { getTriggerTargetDefinition } from '@/triggers/utils/getTriggerTargetDefinition';
import { getTriggerTypeLabelAndIcon } from '@/triggers/utils/getTriggerTypeLabelAndIcon';

type TriggerEditorProps = {
  targetId: TriggerTargetId;
  trigger: Trigger;
  isReadOnly: boolean;
};

export const TriggerEditor = ({
  targetId,
  trigger,
  isReadOnly,
}: TriggerEditorProps) => {
  const { getIcon } = useIcons();
  const { updateSidePanelPageInfo } = useUpdateSidePanelPageInfo();
  const { settings, updateSettings } = useTriggerSettingsDraft({
    triggerId: trigger.id,
    savedSettings: trigger.settings,
  });

  const handleSettingsChange = (update: Partial<TriggerSettings>) => {
    const nextSettings = updateSettings(update);
    const { label, icon } = getTriggerTypeLabelAndIcon({
      settings: nextSettings,
    });

    updateSidePanelPageInfo({ pageTitle: label, pageIcon: getIcon(icon) });
  };

  return (
    <TriggerForm
      triggerId={trigger.id}
      applicationId={trigger.applicationId}
      targetDefinition={getTriggerTargetDefinition(targetId)}
      settings={settings}
      isReadOnly={isReadOnly}
      onSettingsChange={handleSettingsChange}
    />
  );
};
