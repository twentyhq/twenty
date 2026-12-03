import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { getMetadataEntityKeyWithDescendants } from '@/metadata-store/utils/getMetadataEntityKeyWithDescendants';

export const isMetadataEntityStaleWithChildren = ({
  metadataEntityKey,
  staleEntityKeys,
}: {
  metadataEntityKey: MetadataEntityKey;
  staleEntityKeys: MetadataEntityKey[];
}): boolean =>
  getMetadataEntityKeyWithDescendants(metadataEntityKey).some((entityKey) =>
    staleEntityKeys.includes(entityKey),
  );
