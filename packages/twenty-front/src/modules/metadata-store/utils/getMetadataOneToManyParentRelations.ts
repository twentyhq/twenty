import { METADATA_ONE_TO_MANY_RELATIONS } from '@/metadata-store/constants/MetadataOneToManyRelations';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { type MetadataOneToManyRelation } from '@/metadata-store/types/MetadataOneToManyRelation';
import { getMetadataOneToManyRelations } from '@/metadata-store/utils/getMetadataOneToManyRelations';

export const getMetadataOneToManyParentRelations = (
  childMetadataEntityKey: MetadataEntityKey,
): (MetadataOneToManyRelation & {
  parentMetadataEntityKey: MetadataOneToManyParentEntityKey;
})[] =>
  (
    Object.keys(
      METADATA_ONE_TO_MANY_RELATIONS,
    ) as MetadataOneToManyParentEntityKey[]
  ).flatMap((parentMetadataEntityKey) =>
    Object.values(getMetadataOneToManyRelations(parentMetadataEntityKey))
      .filter(
        (relation) =>
          relation.childMetadataEntityKey === childMetadataEntityKey,
      )
      .map((relation) => ({ ...relation, parentMetadataEntityKey })),
  );
