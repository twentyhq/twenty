import { METADATA_ONE_TO_MANY_RELATIONS } from '@/metadata-store/constants/MetadataOneToManyRelations';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';

export const isMetadataOneToManyParentEntityKey = (
  metadataEntityKey: MetadataEntityKey,
): metadataEntityKey is MetadataOneToManyParentEntityKey =>
  metadataEntityKey in METADATA_ONE_TO_MANY_RELATIONS;
