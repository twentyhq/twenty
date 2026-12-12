import { type SearchFieldMetadataEntity } from 'src/engine/metadata-modules/search-field-metadata/search-field-metadata.entity';

export const buildResolveSearchVectorPermissionFieldIds = (
  searchFieldMetadatas: Pick<
    SearchFieldMetadataEntity,
    'fieldMetadataId' | 'tsVectorFieldMetadataId'
  >[],
): ((fieldMetadataId: string) => string[]) => {
  const tsVectorFieldIdsBySourceFieldId = new Map<string, string[]>();

  for (const {
    fieldMetadataId,
    tsVectorFieldMetadataId,
  } of searchFieldMetadatas) {
    tsVectorFieldIdsBySourceFieldId.set(fieldMetadataId, [
      ...(tsVectorFieldIdsBySourceFieldId.get(fieldMetadataId) ?? []),
      tsVectorFieldMetadataId,
    ]);
  }

  return (fieldMetadataId) =>
    tsVectorFieldIdsBySourceFieldId.get(fieldMetadataId) ?? [];
};
