import { type PanePageHistory } from '@/pane-page/types/PanePageHistory';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const panePageHistoryState = createAtomState<PanePageHistory>({
  key: 'pane-page/panePageHistoryState',
  defaultValue: { entries: [], currentEntryIndex: 0 },
});
