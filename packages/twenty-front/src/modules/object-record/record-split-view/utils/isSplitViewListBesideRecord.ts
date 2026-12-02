import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';
import { matchRecordPagePath } from '@/object-record/utils/matchRecordPagePath';

export const isSplitViewListBesideRecord = ({
  firstPaneLocation,
  secondPaneLocation,
}: SplitViewPaneLocations) =>
  matchRecordPagePath(firstPaneLocation.pathname)?.type === 'list' &&
  matchRecordPagePath(secondPaneLocation.pathname)?.type === 'record';
