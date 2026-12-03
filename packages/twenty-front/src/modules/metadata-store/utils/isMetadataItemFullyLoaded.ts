import { METADATA_ONE_TO_MANY_RELATIONS } from '@/metadata-store/constants/MetadataOneToManyRelations';
import {
  type MetadataEntityKey,
  type MetadataStoreItem,
} from '@/metadata-store/states/metadataStoreState';
import { type MetadataOneToManyParentEntityKey } from '@/metadata-store/types/MetadataOneToManyParentEntityKey';
import { getMetadataOneToManyRelations } from '@/metadata-store/utils/getMetadataOneToManyRelations';
import { isDefined } from 'twenty-shared/utils';

export const isMetadataItemFullyLoaded = ({
  metadataEntityKey,
  item,
  getMetadataStoreItem,
}: {
  metadataEntityKey: MetadataEntityKey;
  item: { id: string };
  getMetadataStoreItem: (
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
  ).every(({ childMetadataEntityKey, foreignKey, childIdsKey }) => {
    if (isDefined(childIdsKey)) {
      return Array.isArray((item as Record<string, unknown>)[childIdsKey]);
    }

    const childStoreItem = getMetadataStoreItem(childMetadataEntityKey);

    return (
      childStoreItem.status !== 'empty' &&
      (childStoreItem.current as { id: string }[])
        .filter(
          (child) => (child as Record<string, unknown>)[foreignKey] === item.id,
        )
        .every((child) =>
          isMetadataItemFullyLoaded({
            metadataEntityKey: childMetadataEntityKey,
            item: child,
            getMetadataStoreItem,
          }),
        )
    );
  });
};
