import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { buildValidationRuleFieldDescriptors } from 'src/engine/metadata-modules/validation-rule/utils/build-validation-rule-field-descriptors.util';

export const buildExportedConditionalAvailabilityFields = ({
  objectUniversalIdentifier,
  allFlatEntityMaps: { flatObjectMetadataMaps, flatFieldMetadataMaps },
}: {
  objectUniversalIdentifier: string | null | undefined;
  allFlatEntityMaps: Pick<
    AllFlatEntityMaps,
    'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
  >;
}): ExpressionFieldDescriptor[] | undefined => {
  if (!isDefined(objectUniversalIdentifier)) {
    return undefined;
  }

  const flatObjectMetadata =
    flatObjectMetadataMaps.byUniversalIdentifier[objectUniversalIdentifier];

  if (!isDefined(flatObjectMetadata)) {
    return undefined;
  }

  return buildValidationRuleFieldDescriptors({
    objectMetadataId: flatObjectMetadata.id,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    shouldIncludeInactiveFields: true,
  });
};
