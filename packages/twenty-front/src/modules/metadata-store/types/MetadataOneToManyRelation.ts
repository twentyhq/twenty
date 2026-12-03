import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';

export type MetadataOneToManyRelation = {
  childMetadataEntityKey: MetadataEntityKey;
  foreignKey: string;
  childIdsKey?: string;
};
