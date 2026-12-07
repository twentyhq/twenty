import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isUsableJunctionConfig } from '@/object-record/record-field/ui/utils/junction/isUsableJunctionConfig';
import { type JunctionObjectMetadataItem } from '@/object-record/record-field/ui/utils/junction/types/JunctionObjectMetadataItem';
import { resolveFieldWidgetJunctionConfig } from '@/page-layout/widgets/field/utils/resolveFieldWidgetJunctionConfig';
import {
  getFieldWidgetRelationFilterPath,
  isDefined,
} from 'twenty-shared/utils';

type GetFieldWidgetRelationTraversalArgs = {
  sourceFieldMetadataItem: FieldMetadataItem | undefined;
  nestedRelationFieldMetadataItem?: FieldMetadataItem;
  objectMetadataItems: JunctionObjectMetadataItem[];
};

const getRelationHop = (
  field?: FieldMetadataItem,
  inverseFieldMetadataId = field?.relation?.targetFieldMetadata.id,
) => ({
  relationTargetObjectMetadataId: field?.relation?.targetObjectMetadata.id,
  relationTargetFieldMetadataId: inverseFieldMetadataId,
});

export const getFieldWidgetRelationTraversal = ({
  sourceFieldMetadataItem,
  nestedRelationFieldMetadataItem,
  objectMetadataItems,
}: GetFieldWidgetRelationTraversalArgs) => {
  const junction =
    isDefined(sourceFieldMetadataItem) &&
    !isDefined(nestedRelationFieldMetadataItem)
      ? resolveFieldWidgetJunctionConfig({
          fieldMetadataItem: sourceFieldMetadataItem,
          objectMetadataItems,
        })
      : null;

  if (
    isDefined(junction) &&
    (!isUsableJunctionConfig(junction) ||
      junction.isMorphRelation ||
      !isDefined(junction.sourceField) ||
      !isDefined(junction.targetFields[0]?.relation))
  ) {
    return getFieldWidgetRelationFilterPath({});
  }

  const secondHop =
    nestedRelationFieldMetadataItem ?? junction?.targetFields[0];

  return getFieldWidgetRelationFilterPath({
    sourceField: getRelationHop(
      sourceFieldMetadataItem,
      junction?.sourceField?.id,
    ),
    sourceRelationType: sourceFieldMetadataItem?.relation?.type,
    secondHop: isDefined(secondHop) ? getRelationHop(secondHop) : undefined,
  });
};
