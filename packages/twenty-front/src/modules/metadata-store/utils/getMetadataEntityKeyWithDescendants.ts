import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { getMetadataOneToManyRelations } from '@/metadata-store/utils/getMetadataOneToManyRelations';
import { isMetadataOneToManyParentEntityKey } from '@/metadata-store/utils/isMetadataOneToManyParentEntityKey';

export const getMetadataEntityKeyWithDescendants = (
  metadataEntityKey: MetadataEntityKey,
): MetadataEntityKey[] => {
  if (!isMetadataOneToManyParentEntityKey(metadataEntityKey)) {
    return [metadataEntityKey];
  }

  const childMetadataEntityKeys = Object.values(
    getMetadataOneToManyRelations(metadataEntityKey),
  ).map(({ childMetadataEntityKey }) => childMetadataEntityKey);

  return [
    ...new Set([
      metadataEntityKey,
      ...childMetadataEntityKeys.flatMap(getMetadataEntityKeyWithDescendants),
    ]),
  ];
};
