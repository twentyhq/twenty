import { type METADATA_ONE_TO_MANY_RELATIONS } from '@/metadata-store/constants/MetadataOneToManyRelations';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { type MetadataOneToManyRelationName } from '@/metadata-store/types/MetadataOneToManyRelationName';

export type MetadataOneToManyChildEntityKey<
  TParentEntityKey extends MetadataOneToManyParentEntityKey,
  TRelationName extends MetadataOneToManyRelationName<TParentEntityKey> =
    MetadataOneToManyRelationName<TParentEntityKey>,
> = (typeof METADATA_ONE_TO_MANY_RELATIONS)[TParentEntityKey][TRelationName] extends {
  childMetadataEntityKey: infer TChildEntityKey extends MetadataEntityKey;
}
  ? TChildEntityKey
  : never;
