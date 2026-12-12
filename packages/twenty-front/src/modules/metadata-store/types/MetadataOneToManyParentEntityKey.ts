import { type METADATA_ONE_TO_MANY_RELATIONS } from '@/metadata-store/constants/MetadataOneToManyRelations';

export type MetadataOneToManyParentEntityKey =
  keyof typeof METADATA_ONE_TO_MANY_RELATIONS;
