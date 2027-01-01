import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const splitViewFirstPaneWidthFamilyState = createAtomFamilyState<
  number | null,
  string | null
>({
  key: 'splitViewListPaneWidthFamilyState',
  defaultValue: null,
  useLocalStorage: true,
  localStorageOptions: { getOnInit: true },
});
