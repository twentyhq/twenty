import {
  metadataStoreState,
  type MetadataEntityKey,
} from '@/metadata-store/states/metadataStoreState';
import { areMetadataItemRelationsFullyLoaded } from '@/metadata-store/utils/areMetadataItemRelationsFullyLoaded';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';
import { isDefined } from 'twenty-shared/utils';

export const areMetadataItemRelationsFullyLoadedFamilySelector =
  createAtomFamilySelector<
    boolean,
    { metadataEntityKey: MetadataEntityKey; id: string }
  >({
    key: 'areMetadataItemRelationsFullyLoadedFamilySelector',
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
          areMetadataItemRelationsFullyLoaded({
            metadataEntityKey,
            item,
            getMetadataStoreEntry: (childMetadataEntityKey) =>
              get(metadataStoreState, childMetadataEntityKey),
          })
        );
      },
  });
