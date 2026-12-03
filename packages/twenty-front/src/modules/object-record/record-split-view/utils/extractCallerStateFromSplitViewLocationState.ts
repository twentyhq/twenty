import { isPlainObject } from 'twenty-shared/utils';

import { SPLIT_VIEW_HISTORY_STATE_FIELD_NAMES } from '@/object-record/record-split-view/constants/SplitViewHistoryStateFieldNames';
import { SPLIT_VIEW_HISTORY_STATE_KEY } from '@/object-record/record-split-view/constants/SplitViewHistoryStateKey';

export const extractCallerStateFromSplitViewLocationState = (
  locationState: unknown,
): unknown => {
  if (
    !isPlainObject(locationState) ||
    !Object.hasOwn(locationState, SPLIT_VIEW_HISTORY_STATE_KEY)
  ) {
    return locationState;
  }
  const {
    [SPLIT_VIEW_HISTORY_STATE_KEY]: savedSplitViewHistoryState,
    ...callerState
  } = locationState;
  if (!isPlainObject(savedSplitViewHistoryState)) {
    return locationState;
  }
  if (Object.hasOwn(savedSplitViewHistoryState, 'callerState')) {
    return savedSplitViewHistoryState.callerState;
  }
  const hasPaneHistory = SPLIT_VIEW_HISTORY_STATE_FIELD_NAMES.some(
    (fieldName) => fieldName in savedSplitViewHistoryState,
  );
  if (!hasPaneHistory) {
    return locationState;
  }
  return Object.keys(callerState).length > 0 ? callerState : null;
};
