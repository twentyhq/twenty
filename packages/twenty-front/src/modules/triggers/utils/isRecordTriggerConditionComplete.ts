import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type TriggerDatabaseEventSettings } from '@/triggers/types/TriggerSettings';
import { compileRecordTriggerCondition } from '@/triggers/utils/compileRecordTriggerCondition';
import { buildValidationRuleFieldDescriptors } from '@/validation-rules/utils/buildValidationRuleFieldDescriptors';

export const isRecordTriggerConditionComplete = ({
  settings,
  objectMetadataItems,
}: {
  settings: TriggerDatabaseEventSettings;
  objectMetadataItems: Pick<EnrichedObjectMetadataItem, 'id' | 'fields'>[];
}): boolean => {
  const objectMetadataItem = objectMetadataItems.find(
    ({ id }) => id === settings.objectMetadataId,
  );

  if (!isNonEmptyString(settings.condition) || !isDefined(objectMetadataItem)) {
    return true;
  }

  return compileRecordTriggerCondition({
    expression: settings.condition,
    fields: buildValidationRuleFieldDescriptors({
      objectMetadataItem,
      objectMetadataItems,
    }),
  }).isValid;
};
