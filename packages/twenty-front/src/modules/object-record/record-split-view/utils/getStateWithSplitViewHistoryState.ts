import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { SPLIT_VIEW_HISTORY_STATE_KEY } from '@/object-record/record-split-view/constants/SplitViewHistoryStateKey';
import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';

export const getStateWithSplitViewHistoryState = ({
  state,
  splitViewHistoryState,
}: {
  state?: unknown;
  splitViewHistoryState: SplitViewHistoryState;
}): unknown => {
  if (!Object.values(splitViewHistoryState).some(isDefined)) {
    if (isPlainObject(state) && SPLIT_VIEW_HISTORY_STATE_KEY in state) {
      const remainingState = { ...state };
      delete remainingState[SPLIT_VIEW_HISTORY_STATE_KEY];
      return remainingState;
    }
    return state;
  }

  return {
    ...(isPlainObject(state) ? state : {}),
    [SPLIT_VIEW_HISTORY_STATE_KEY]: splitViewHistoryState,
  };
};
