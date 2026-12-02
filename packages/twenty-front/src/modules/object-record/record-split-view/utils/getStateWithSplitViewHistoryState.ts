import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { SPLIT_VIEW_HISTORY_STATE_KEY } from '@/object-record/record-split-view/constants/SplitViewHistoryStateKey';
import { getSplitViewCallerState } from '@/object-record/record-split-view/utils/getSplitViewCallerState';
import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';

const canMergeCallerState = (
  state: unknown,
): state is Record<string, unknown> => {
  if (!isPlainObject(state)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(state);
  return prototype === Object.prototype || prototype === null;
};

export const getStateWithSplitViewHistoryState = ({
  state,
  splitViewHistoryState,
}: {
  state?: unknown;
  splitViewHistoryState: SplitViewHistoryState;
}): unknown => {
  const callerState = getSplitViewCallerState(state);
  if (!Object.values(splitViewHistoryState).some(isDefined)) {
    if (
      isPlainObject(callerState) &&
      SPLIT_VIEW_HISTORY_STATE_KEY in callerState
    ) {
      const remainingState = { ...callerState };
      delete remainingState[SPLIT_VIEW_HISTORY_STATE_KEY];
      return remainingState;
    }
    return callerState;
  }

  if (callerState !== undefined && !canMergeCallerState(callerState)) {
    return {
      [SPLIT_VIEW_HISTORY_STATE_KEY]: { ...splitViewHistoryState, callerState },
    };
  }

  return {
    ...(canMergeCallerState(callerState) ? callerState : {}),
    [SPLIT_VIEW_HISTORY_STATE_KEY]: splitViewHistoryState,
  };
};
