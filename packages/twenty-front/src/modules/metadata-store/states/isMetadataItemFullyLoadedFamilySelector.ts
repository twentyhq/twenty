import {
  metadataStoreState,
  type MetadataEntityKey,
} from '@/metadata-store/states/metadataStoreState';
import { isMetadataItemFullyLoaded } from '@/metadata-store/utils/isMetadataItemFullyLoaded';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';
import { isDefined } from 'twenty-shared/utils';

export const isMetadataItemFullyLoadedFamilySelector = createAtomFamilySelector<
  boolean,
  { metadataEntityKey: MetadataEntityKey; id: string }
>({
  key: 'isMetadataItemFullyLoadedFamilySelector',
  get:
    ({ metadataEntityKey, id }) =>
    ({ get }) => {
      const item = (
        get(metadataStoreState, metadataEntityKey).current as {
          id: string;
        }[]
      ).find((storedItem) => storedItem.id === id);

      return (
        isDefined(item) &&
        isMetadataItemFullyLoaded({
          metadataEntityKey,
          item,
          getMetadataStoreItem: (childMetadataEntityKey) =>
            get(metadataStoreState, childMetadataEntityKey),
        })
      );
    },
});
