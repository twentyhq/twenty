import {
  metadataStoreState,
  type MetadataEntityKey,
} from '@/metadata-store/states/metadataStoreState';
import { isMetadataStoreEntityUpToDate } from '@/metadata-store/utils/isMetadataStoreEntityUpToDate';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const isMetadataStoreEntityUpToDateFamilySelector =
  createAtomFamilySelector<boolean, MetadataEntityKey>({
    key: 'isMetadataStoreEntityUpToDateFamilySelector',
    get:
      (metadataEntityKey) =>
      ({ get }) =>
        isMetadataStoreEntityUpToDate(
          get(metadataStoreState, metadataEntityKey),
        ),
  });
