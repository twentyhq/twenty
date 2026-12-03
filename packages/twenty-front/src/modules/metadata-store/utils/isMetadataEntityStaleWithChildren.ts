import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { getMetadataEntityKeyWithChildren } from '@/metadata-store/utils/getMetadataEntityKeyWithChildren';

export const isMetadataEntityStaleWithChildren = ({
  metadataEntityKey,
  staleEntityKeys,
}: {
  metadataEntityKey: MetadataEntityKey;
  staleEntityKeys: MetadataEntityKey[];
}): boolean =>
  getMetadataEntityKeyWithChildren(metadataEntityKey).some((entityKey) =>
    staleEntityKeys.includes(entityKey),
  );
