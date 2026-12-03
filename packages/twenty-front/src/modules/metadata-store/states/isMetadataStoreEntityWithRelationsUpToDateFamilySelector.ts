import {
  metadataStoreState,
  type MetadataEntityKey,
} from '@/metadata-store/states/metadataStoreState';
import { isMetadataStoreEntityWithRelationsUpToDate } from '@/metadata-store/utils/isMetadataStoreEntityWithRelationsUpToDate';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const isMetadataStoreEntityWithRelationsUpToDateFamilySelector =
  createAtomFamilySelector<boolean, MetadataEntityKey>({
    key: 'isMetadataStoreEntityWithRelationsUpToDateFamilySelector',
    get:
      (metadataEntityKey) =>
      ({ get }) =>
        isMetadataStoreEntityWithRelationsUpToDate({
          metadataEntityKey,
          getMetadataStoreItem: (entityKey) =>
            get(metadataStoreState, entityKey),
        }),
  });
