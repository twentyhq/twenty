import { RECORD_SPLIT_VIEW_LIST_PANE_CONSTRAINTS } from '@/object-record/record-split-view/constants/RecordSplitViewListPaneConstraints';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const recordSplitViewListPaneWidthFamilyState = createAtomFamilyState<
  number,
  string
>({
  key: 'recordSplitViewListPaneWidthFamilyState',
  defaultValue: RECORD_SPLIT_VIEW_LIST_PANE_CONSTRAINTS.default,
  useLocalStorage: true,
  localStorageOptions: { getOnInit: true },
});
