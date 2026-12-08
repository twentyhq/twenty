import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type JunctionObjectMetadataItem } from '@/object-record/record-field/ui/utils/junction/types/JunctionObjectMetadataItem';
import { getFieldWidgetRelationTraversal as getTraversal } from 'twenty-shared/utils';

export const getFieldWidgetRelationTraversal = ({
  sourceFieldMetadataItem,
  nestedRelationFieldMetadataItem,
  objectMetadataItems,
}: {
  sourceFieldMetadataItem?: FieldMetadataItem;
  nestedRelationFieldMetadataItem?: FieldMetadataItem;
  objectMetadataItems: JunctionObjectMetadataItem[];
}) =>
  getTraversal({
    sourceFieldMetadataItem,
    nestedRelationFieldMetadataItem,
    findObject: (id) => objectMetadataItems.find((object) => object.id === id),
  });
