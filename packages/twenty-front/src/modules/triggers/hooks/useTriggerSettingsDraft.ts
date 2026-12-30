import { useEffect, useState } from 'react';
import { useDebouncedCallback } from 'use-debounce';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { usePersistTrigger } from '@/triggers/hooks/usePersistTrigger';
import { type TriggerSettings } from '@/triggers/types/TriggerSettings';
import { areTriggerSettingsComplete } from '@/triggers/utils/areTriggerSettingsComplete';

const TRIGGER_SETTINGS_SAVE_DEBOUNCE_MS = 500;

export const useTriggerSettingsDraft = <TSettings extends TriggerSettings>({
  triggerId,
  savedSettings,
}: {
  triggerId: string;
  savedSettings: TSettings;
}) => {
  // Only the edited values are held, so the others follow what the server returns
  const [editedSettings, setEditedSettings] = useState<Partial<TSettings>>({});
  const settings = { ...savedSettings, ...editedSettings };
  const { objectMetadataItems } = useObjectMetadataItems();
  const { updateTriggerSettings } = usePersistTrigger();
  const saveSettings = useDebouncedCallback(
    updateTriggerSettings,
    TRIGGER_SETTINGS_SAVE_DEBOUNCE_MS,
  );

  useEffect(() => () => void saveSettings.flush(), [saveSettings]);

  const updateSettings = (update: Partial<TSettings>): TSettings => {
    const nextSettings = { ...settings, ...update };

    setEditedSettings((previous) => ({ ...previous, ...update }));

    // An unfinished value also drops the previous pending save, which it replaces
    saveSettings.cancel();

    if (
      areTriggerSettingsComplete({
        settings: nextSettings,
        savedSettings,
        objectMetadataItems,
      })
    ) {
      saveSettings({ id: triggerId, settings: nextSettings });
    }

    return nextSettings;
  };

  return { settings, updateSettings };
};
