import { isNonEmptyString } from '@sniptt/guards';
import { isValidCronPattern } from 'twenty-shared/application';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type TriggerSettings } from '@/triggers/types/TriggerSettings';
import { isRecordTriggerConditionComplete } from '@/triggers/utils/isRecordTriggerConditionComplete';

export const areTriggerSettingsComplete = ({
  settings,
  savedSettings,
  objectMetadataItems,
}: {
  settings: TriggerSettings;
  savedSettings: TriggerSettings;
  objectMetadataItems: Pick<EnrichedObjectMetadataItem, 'id' | 'fields'>[];
}): boolean => {
  if (settings.__typename === 'TriggerCronSettings') {
    return isValidCronPattern(settings.pattern);
  }

  if (settings.__typename === 'TriggerRouteSettings') {
    return isNonEmptyString(settings.path?.trim());
  }

  if (settings.__typename === 'TriggerDatabaseEventSettings') {
    // Like the server, a saved condition broken by a deleted field does not block other edits
    const isConditionSaved =
      savedSettings.__typename === 'TriggerDatabaseEventSettings' &&
      savedSettings.condition === settings.condition;

    return (
      isConditionSaved ||
      isRecordTriggerConditionComplete({ settings, objectMetadataItems })
    );
  }

  return true;
};
