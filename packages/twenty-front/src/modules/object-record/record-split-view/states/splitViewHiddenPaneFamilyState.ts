import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const splitViewHiddenPaneFamilyState = createAtomFamilyState<
  SplitViewPane | null,
  string
>({
  key: 'splitViewHiddenPaneFamilyState',
  defaultValue: null,
  useLocalStorage: true,
  localStorageOptions: { getOnInit: true },
});
