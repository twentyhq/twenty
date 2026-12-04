import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { RelationType } from '~/generated-metadata/graphql';

export type MorphRelationTarget = {
  fieldMetadataId: string;
  label: string;
  icon?: string | null;
};

export const getMorphRelationTargets = ({
  morphFieldMetadataItem,
  objectMetadataItems,
}: {
  morphFieldMetadataItem: Pick<FieldMetadataItem, 'morphRelations'>;
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelSingular' | 'icon'
  >[];
}): MorphRelationTarget[] =>
  (morphFieldMetadataItem.morphRelations ?? [])
    .filter((morphRelation) => morphRelation.type === RelationType.MANY_TO_ONE)
    .map((morphRelation) => {
      const targetObjectMetadataItem = objectMetadataItems.find(
        (objectMetadataItem) =>
          objectMetadataItem.nameSingular ===
          morphRelation.targetObjectMetadata.nameSingular,
      );

      return {
        fieldMetadataId: morphRelation.sourceFieldMetadata.id,
        label:
          targetObjectMetadataItem?.labelSingular ??
          morphRelation.targetObjectMetadata.nameSingular,
        icon: targetObjectMetadataItem?.icon,
      };
    })
    .sort((targetA, targetB) => targetA.label.localeCompare(targetB.label));
