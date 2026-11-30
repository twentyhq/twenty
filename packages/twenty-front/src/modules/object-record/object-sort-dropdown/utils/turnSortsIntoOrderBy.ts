import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import { hasObjectMetadataItemPositionField } from '@/object-metadata/utils/hasObjectMetadataItemPositionField';
import { type RecordSort } from '@/object-record/record-sort/types/RecordSort';
import { type RecordGqlOperationOrderBy } from 'twenty-shared/types';
import {
  findById,
  isDefined,
  turnRecordSortsIntoOrderBy,
} from 'twenty-shared/utils';

export const turnSortsIntoOrderBy = (
  objectMetadataItem: EnrichedObjectMetadataItem,
  sorts: RecordSort[],
  objectMetadataItems: EnrichedObjectMetadataItem[] = [],
): RecordGqlOperationOrderBy =>
  turnRecordSortsIntoOrderBy({
    recordSorts: sorts,
    findFieldById: (fieldMetadataId) =>
      (objectMetadataItem?.fields ?? []).find(findById(fieldMetadataId)) ??
      objectMetadataItems
        .flatMap((item) => item.fields)
        .find(findById(fieldMetadataId)),
    findRelationLabelIdentifierField: (relationField) => {
      const relatedObjectMetadataItem = objectMetadataItems.find(
        (item) =>
          item.nameSingular ===
          relationField.relation?.targetObjectMetadata?.nameSingular,
      );

      return isDefined(relatedObjectMetadataItem)
        ? getLabelIdentifierFieldMetadataItem(relatedObjectMetadataItem)
        : undefined;
    },
    shouldOrderByPosition:
      !objectMetadataItem.isRemote &&
      hasObjectMetadataItemPositionField(objectMetadataItem),
  });
