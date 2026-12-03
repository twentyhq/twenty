import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';

export const SPLIT_VIEW_HISTORY_STATE_FIELD_NAMES = [
  'initialListPath',
  'parentViews',
  'standaloneRecordPathname',
  'secondPaneRevealId',
] as const satisfies (keyof SplitViewHistoryState)[];
