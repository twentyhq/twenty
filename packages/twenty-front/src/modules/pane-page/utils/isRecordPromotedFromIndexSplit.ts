import { SPLIT_VIEW_ROUTE_PATHS } from '@/app/routing/split-view/constants/SplitViewRoutePaths';
import { type PanePageHistoryEntry } from '@/pane-page/types/PanePageHistoryEntry';
import { isMatchingPathname } from '~/utils/isMatchingPathname';

export const isRecordPromotedFromIndexSplit = ({
  indexSplitEntry,
  firstPanePageId,
}: {
  indexSplitEntry: Pick<PanePageHistoryEntry, 'pathname' | 'panePageIds'>;
  firstPanePageId: string;
}) =>
  indexSplitEntry.panePageIds.second === firstPanePageId &&
  isMatchingPathname(indexSplitEntry.pathname, SPLIT_VIEW_ROUTE_PATHS.list);
