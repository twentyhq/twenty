import { type JunctionField } from './JunctionMetadata';

export const doesFieldMetadataItemMatchFieldMetadataId = ({
  fieldMetadataItem,
  fieldMetadataId,
}: {
  fieldMetadataItem: Pick<JunctionField, 'id' | 'relation' | 'morphRelations'>;
  fieldMetadataId: string;
}): boolean =>
  fieldMetadataItem.id === fieldMetadataId ||
  fieldMetadataItem.relation?.sourceFieldMetadata.id === fieldMetadataId ||
  (fieldMetadataItem.morphRelations ?? []).some(
    ({ sourceFieldMetadata }) => sourceFieldMetadata.id === fieldMetadataId,
  );
