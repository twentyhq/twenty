import { type TriggerSettings } from 'twenty-shared/application';
import { isDefined, printStoredExpressionTree } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { buildValidationRuleFieldDescriptors } from 'src/engine/metadata-modules/validation-rule/utils/build-validation-rule-field-descriptors.util';

// Clients read and write conditions as text, so the stored tree is printed with the current field names
export const printTriggerCondition = ({
  settings,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  settings: TriggerSettings;
} & Pick<
  AllFlatEntityMaps,
  'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
>): string | undefined => {
  if (!('conditionTree' in settings) || !isDefined(settings.conditionTree)) {
    return undefined;
  }

  return printStoredExpressionTree({
    tree: settings.conditionTree,
    fields:
      'objectMetadataId' in settings && isDefined(settings.objectMetadataId)
        ? buildValidationRuleFieldDescriptors({
            objectMetadataId: settings.objectMetadataId,
            flatObjectMetadataMaps,
            flatFieldMetadataMaps,
            shouldIncludeInactiveFields: true,
          })
        : [],
  });
};
