import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const isRecordSplitViewListShownFamilyState = createAtomFamilyState<
  boolean,
  string
>({
  key: 'isRecordSplitViewListShownFamilyState',
  defaultValue: true,
  useLocalStorage: true,
  localStorageOptions: { getOnInit: true },
});
