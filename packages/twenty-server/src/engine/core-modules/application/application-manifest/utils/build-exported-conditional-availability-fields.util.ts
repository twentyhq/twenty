import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { buildValidationRuleFieldDescriptors } from 'src/engine/metadata-modules/validation-rule/utils/build-validation-rule-field-descriptors.util';

export const buildExportedConditionalAvailabilityFields = ({
  objectUniversalIdentifier,
  allFlatEntityMaps,
}: {
  objectUniversalIdentifier: string | null | undefined;
  allFlatEntityMaps: Pick<
    AllFlatEntityMaps,
    'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
  >;
}): ExpressionFieldDescriptor[] | undefined => {
  const objectMetadataId = isDefined(objectUniversalIdentifier)
    ? allFlatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier[
        objectUniversalIdentifier
      ]?.id
    : undefined;

  return isDefined(objectMetadataId)
    ? buildValidationRuleFieldDescriptors({
        objectMetadataId,
        flatObjectMetadataMaps: allFlatEntityMaps.flatObjectMetadataMaps,
        flatFieldMetadataMaps: allFlatEntityMaps.flatFieldMetadataMaps,
        shouldIncludeInactiveFields: true,
      })
    : undefined;
};
