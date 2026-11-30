import {
  metadataStoreState,
  type MetadataEntityKey,
} from '@/metadata-store/states/metadataStoreState';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

const NO_COMPLETE_SCOPE_IDS: string[] = [];

export const metadataStoreCompleteScopeIdsFamilySelector =
  createAtomFamilySelector<string[], MetadataEntityKey>({
    key: 'metadataStoreCompleteScopeIdsFamilySelector',
    get:
      (entityKey: MetadataEntityKey) =>
      ({ get }) =>
        get(metadataStoreState, entityKey).completeScopeIds ??
        NO_COMPLETE_SCOPE_IDS,
  });
