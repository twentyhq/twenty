import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { type MetadataStoreScope } from '@/metadata-store/types/MetadataStoreScope';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

const NO_COMPLETE_SCOPE_VALUES: string[] = [];

export const metadataStoreCompleteScopeValuesFamilySelector =
  createAtomFamilySelector<string[], MetadataStoreScope>({
    key: 'metadataStoreCompleteScopeValuesFamilySelector',
    get:
      ({ metadataEntityKey, field }) =>
      ({ get }) =>
        get(metadataStoreState, metadataEntityKey).completeScopes?.[field] ??
        NO_COMPLETE_SCOPE_VALUES,
  });
