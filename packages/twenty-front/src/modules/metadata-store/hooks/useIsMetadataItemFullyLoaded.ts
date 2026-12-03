import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { isMetadataItemFullyLoadedFamilySelector } from '@/metadata-store/states/isMetadataItemFullyLoadedFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

export const useIsMetadataItemFullyLoaded = ({
  metadataEntityKey,
  id,
}: {
  metadataEntityKey: MetadataEntityKey;
  id: string | null | undefined;
}) =>
  useAtomFamilySelectorValue(isMetadataItemFullyLoadedFamilySelector, {
    metadataEntityKey,
    id: id ?? '',
  });
