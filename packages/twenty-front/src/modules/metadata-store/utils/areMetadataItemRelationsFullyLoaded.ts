import { METADATA_ONE_TO_MANY_RELATIONS } from '@/metadata-store/constants/MetadataOneToManyRelations';
import {
  type MetadataEntityKey,
  type MetadataStoreItem,
} from '@/metadata-store/states/metadataStoreState';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { getMetadataOneToManyRelations } from '@/metadata-store/utils/getMetadataOneToManyRelations';
import { isMetadataStoreEntityUpToDate } from '@/metadata-store/utils/isMetadataStoreEntityUpToDate';
import { isDefined } from 'twenty-shared/utils';

export const areMetadataItemRelationsFullyLoaded = ({
  metadataEntityKey,
  item,
  getMetadataStoreEntry,
}: {
  metadataEntityKey: MetadataEntityKey;
  item: { id: string };
  getMetadataStoreEntry: (
    metadataEntityKey: MetadataEntityKey,
  ) => MetadataStoreItem;
}): boolean => {
  if (!(metadataEntityKey in METADATA_ONE_TO_MANY_RELATIONS)) {
    return true;
  }

  return Object.values(
    getMetadataOneToManyRelations(
      metadataEntityKey as MetadataOneToManyParentEntityKey,
    ),
  ).every(({ childMetadataEntityKey, foreignKey, fullyLoadedKey }) => {
    if (isDefined(fullyLoadedKey)) {
      return (item as Record<string, unknown>)[fullyLoadedKey] === true;
    }

    const childStoreItem = getMetadataStoreEntry(childMetadataEntityKey);

    return (
      isMetadataStoreEntityUpToDate(childStoreItem) &&
      (childStoreItem.current as { id: string }[])
        .filter(
          (child) => (child as Record<string, unknown>)[foreignKey] === item.id,
        )
        .every((child) =>
          areMetadataItemRelationsFullyLoaded({
            metadataEntityKey: childMetadataEntityKey,
            item: child,
            getMetadataStoreEntry,
          }),
        )
    );
  });
};
