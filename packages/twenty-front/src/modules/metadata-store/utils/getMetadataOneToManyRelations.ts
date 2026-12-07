import { METADATA_ONE_TO_MANY_RELATIONS } from '@/metadata-store/constants/MetadataOneToManyRelations';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { type MetadataOneToManyRelation } from '@/metadata-store/types/MetadataOneToManyRelation';

export const getMetadataOneToManyRelations = (
  parentMetadataEntityKey: MetadataOneToManyParentEntityKey,
) =>
  METADATA_ONE_TO_MANY_RELATIONS[parentMetadataEntityKey] as Record<
    string,
    MetadataOneToManyRelation
  >;
