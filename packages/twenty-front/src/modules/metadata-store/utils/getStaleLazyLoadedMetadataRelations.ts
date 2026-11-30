import { LAZY_LOADED_METADATA_RELATION_NAMES } from '@/metadata-store/constants/LazyLoadedMetadataRelationNames';
import { LAZY_LOADED_METADATA_RELATIONS } from '@/metadata-store/constants/LazyLoadedMetadataRelations';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';

export const getStaleLazyLoadedMetadataRelations = (
  staleMetadataEntityKeys: MetadataEntityKey[],
) =>
  LAZY_LOADED_METADATA_RELATION_NAMES.filter((relation) =>
    LAZY_LOADED_METADATA_RELATIONS[relation].metadataEntityKeys.some(
      (metadataEntityKey) =>
        staleMetadataEntityKeys.includes(metadataEntityKey),
    ),
  );
