import { isPlainObject } from 'twenty-shared/utils';

import { SPLIT_VIEW_HISTORY_STATE_KEY } from '@/object-record/record-split-view/constants/SplitViewHistoryStateKey';

export const getSplitViewCallerState = (state: unknown): unknown => {
  if (
    !isPlainObject(state) ||
    !Object.hasOwn(state, SPLIT_VIEW_HISTORY_STATE_KEY)
  ) {
    return state;
  }
  const { [SPLIT_VIEW_HISTORY_STATE_KEY]: metadata, ...callerState } = state;
  if (!isPlainObject(metadata)) {
    return state;
  }
  if (Object.hasOwn(metadata, 'callerState')) {
    return metadata.callerState;
  }
  const containsPaneHistory =
    'initialListPath' in metadata ||
    'parentViews' in metadata ||
    'standaloneRecordPathname' in metadata ||
    'secondPaneRevealId' in metadata;
  if (!containsPaneHistory) {
    return state;
  }
  return Object.keys(callerState).length > 0 ? callerState : null;
};
