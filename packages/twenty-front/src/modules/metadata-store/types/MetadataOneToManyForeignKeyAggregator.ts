import { type METADATA_ONE_TO_MANY_RELATIONS } from '@/metadata-store/constants/MetadataOneToManyRelations';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';

export type MetadataOneToManyForeignKeyAggregator<
  TParentEntityKey extends MetadataOneToManyParentEntityKey,
> = {
  [
    TRelationName in keyof (typeof METADATA_ONE_TO_MANY_RELATIONS)[TParentEntityKey]
  ]: (typeof METADATA_ONE_TO_MANY_RELATIONS)[TParentEntityKey][TRelationName] extends {
    foreignKeyAggregator: infer TForeignKeyAggregator extends string;
  }
    ? TForeignKeyAggregator
    : never;
}[keyof (typeof METADATA_ONE_TO_MANY_RELATIONS)[TParentEntityKey]];
