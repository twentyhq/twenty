import { METADATA_ONE_TO_MANY_RELATIONS } from '@/metadata-store/constants/MetadataOneToManyRelations';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { getMetadataOneToManyRelations } from '@/metadata-store/utils/getMetadataOneToManyRelations';

export const getMetadataEntityKeyWithDescendants = (
  metadataEntityKey: MetadataEntityKey,
): MetadataEntityKey[] => {
  if (!(metadataEntityKey in METADATA_ONE_TO_MANY_RELATIONS)) {
    return [metadataEntityKey];
  }

  const childMetadataEntityKeys = Object.values(
    getMetadataOneToManyRelations(
      metadataEntityKey as MetadataOneToManyParentEntityKey,
    ),
  ).map(({ childMetadataEntityKey }) => childMetadataEntityKey);

  return [
    ...new Set([
      metadataEntityKey,
      ...childMetadataEntityKeys.flatMap(getMetadataEntityKeyWithDescendants),
    ]),
  ];
};
