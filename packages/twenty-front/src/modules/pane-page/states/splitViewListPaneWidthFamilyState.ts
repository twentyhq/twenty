import { SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS } from '@/pane-page/constants/SplitViewListPaneWidthConstraints';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const splitViewListPaneWidthFamilyState = createAtomFamilyState<
  number,
  string
>({
  key: 'splitViewListPaneWidthFamilyState',
  defaultValue: SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS.default,
  useLocalStorage: true,
  localStorageOptions: { getOnInit: true },
});
