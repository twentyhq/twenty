import { isNonEmptyString } from '@sniptt/guards';
import { isValidCronPattern } from 'twenty-shared/application';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type TriggerSettings } from '@/triggers/types/TriggerSettings';
import { compileAppEventTriggerCondition } from '@/triggers/utils/compileAppEventTriggerCondition';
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

  // Like the server, a saved condition broken by a deleted field does not block other edits
  const isConditionSaved =
    'condition' in savedSettings &&
    savedSettings.condition === settings.condition;

  if (isConditionSaved || !isNonEmptyString(settings.condition)) {
    return true;
  }

  return settings.__typename === 'TriggerDatabaseEventSettings'
    ? isRecordTriggerConditionComplete({ settings, objectMetadataItems })
    : compileAppEventTriggerCondition({ expression: settings.condition })
        .isValid;
};
