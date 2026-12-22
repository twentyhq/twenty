import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isFilterOnActorWorkspaceMemberSubField } from '@/object-record/object-filter-dropdown/utils/isFilterOnActorWorkspaceMemberSubField';
import { getTargetObjectMetadataIdsFromField } from '@/object-record/record-field/ui/utils/junction/getTargetObjectMetadataIdsFromField';
import { StandardObjectNameSingular } from 'twenty-shared/types';

export const getRelationFilterTargetObjectMetadataItems = ({
  fieldMetadataItem,
  objectMetadataItems,
  subFieldName,
}: {
  fieldMetadataItem: Pick<FieldMetadataItem, 'relation' | 'morphRelations'>;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  subFieldName?: string | null;
}): EnrichedObjectMetadataItem[] => {
  if (isFilterOnActorWorkspaceMemberSubField(subFieldName)) {
    return objectMetadataItems.filter(
      ({ nameSingular }) =>
        nameSingular === StandardObjectNameSingular.WorkspaceMember,
    );
  }

  const targetObjectMetadataIds =
    getTargetObjectMetadataIdsFromField(fieldMetadataItem);

  return objectMetadataItems.filter((objectMetadataItem) =>
    targetObjectMetadataIds.includes(objectMetadataItem.id),
  );
};
