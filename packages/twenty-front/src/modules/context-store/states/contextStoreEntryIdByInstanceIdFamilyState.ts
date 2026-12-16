import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const contextStoreEntryIdByInstanceIdFamilyState = createAtomFamilyState<
  string | null,
  string
>({
  key: 'contextStoreEntryIdByInstanceIdFamilyState',
  defaultValue: null,
});
