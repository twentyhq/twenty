import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';

export type LazyLoadedMetadataRelationDefinition = {
  parentMetadataEntityKey: MetadataEntityKey;
  metadataEntityKeys: readonly MetadataEntityKey[];
};
