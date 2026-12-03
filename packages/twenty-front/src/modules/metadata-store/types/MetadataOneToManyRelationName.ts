import { type METADATA_ONE_TO_MANY_RELATIONS } from '@/metadata-store/constants/MetadataOneToManyRelations';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';

export type MetadataOneToManyRelationName<
  TParentEntityKey extends MetadataOneToManyParentEntityKey,
> = keyof (typeof METADATA_ONE_TO_MANY_RELATIONS)[TParentEntityKey] & string;
