import {
  type MetadataEntityKey,
  type MetadataStoreItem,
} from '@/metadata-store/states/metadataStoreState';
import { getMetadataEntityKeyWithChildren } from '@/metadata-store/utils/getMetadataEntityKeyWithChildren';
import { isMetadataStoreEntityUpToDate } from '@/metadata-store/utils/isMetadataStoreEntityUpToDate';

export const isMetadataStoreEntityWithRelationsUpToDate = ({
  metadataEntityKey,
  getMetadataStoreItem,
}: {
  metadataEntityKey: MetadataEntityKey;
  getMetadataStoreItem: (
    metadataEntityKey: MetadataEntityKey,
  ) => MetadataStoreItem;
}) =>
  getMetadataEntityKeyWithChildren(metadataEntityKey).every((entityKey) =>
    isMetadataStoreEntityUpToDate(getMetadataStoreItem(entityKey)),
  );
