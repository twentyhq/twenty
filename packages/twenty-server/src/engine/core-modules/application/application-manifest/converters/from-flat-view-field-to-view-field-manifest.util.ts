import { type ViewFieldManifest } from 'twenty-shared/application';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { fromConditionalAvailabilityNodeToExpression } from 'src/engine/core-modules/application/application-manifest/converters/from-conditional-availability-node-to-expression.util';
import { type UniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-field.type';

export const fromFlatViewFieldToViewFieldManifest = ({
  flatViewField,
  conditionalAvailabilityFields,
}: {
  flatViewField: UniversalFlatViewField;
  conditionalAvailabilityFields?: ExpressionFieldDescriptor[];
}): ViewFieldManifest => {
  const conditionalAvailability = fromConditionalAvailabilityNodeToExpression({
    node: flatViewField.conditionalAvailability,
    fields: conditionalAvailabilityFields,
  });

  return {
    universalIdentifier: flatViewField.universalIdentifier,
    fieldMetadataUniversalIdentifier:
      flatViewField.fieldMetadataUniversalIdentifier,
    position: flatViewField.position,
    isVisible: flatViewField.isVisible,
    size: flatViewField.size,
    ...(flatViewField.isCanonical ? {} : { isCanonical: false }),
    ...(isDefined(flatViewField.aggregateOperation)
      ? { aggregateOperation: flatViewField.aggregateOperation }
      : {}),
    ...(isDefined(flatViewField.viewFieldGroupUniversalIdentifier)
      ? {
          viewFieldGroupUniversalIdentifier:
            flatViewField.viewFieldGroupUniversalIdentifier,
        }
      : {}),
    ...(isDefined(flatViewField.relationTargetFieldMetadataUniversalIdentifier)
      ? {
          relationTargetFieldMetadataUniversalIdentifier:
            flatViewField.relationTargetFieldMetadataUniversalIdentifier,
        }
      : {}),
    ...(isDefined(flatViewField.universalRelationScope)
      ? { relationScope: flatViewField.universalRelationScope }
      : {}),
    ...(isDefined(flatViewField.label) ? { label: flatViewField.label } : {}),
    ...(isDefined(conditionalAvailability) ? { conditionalAvailability } : {}),
  };
};
