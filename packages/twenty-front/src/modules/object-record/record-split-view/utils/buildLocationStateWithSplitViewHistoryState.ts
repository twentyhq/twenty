import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { SPLIT_VIEW_HISTORY_STATE_KEY } from '@/object-record/record-split-view/constants/SplitViewHistoryStateKey';
import { extractCallerStateFromSplitViewLocationState } from '@/object-record/record-split-view/utils/extractCallerStateFromSplitViewLocationState';
import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';

const isMergeableCallerState = (
  state: unknown,
): state is Record<string, unknown> => {
  if (!isPlainObject(state)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(state);
  return prototype === Object.prototype || prototype === null;
};

export const buildLocationStateWithSplitViewHistoryState = ({
  state,
  splitViewHistoryState,
}: {
  state?: unknown;
  splitViewHistoryState: SplitViewHistoryState;
}): unknown => {
  const callerState = extractCallerStateFromSplitViewLocationState(state);
  if (!Object.values(splitViewHistoryState).some(isDefined)) {
    return callerState;
  }

  if (
    isMergeableCallerState(callerState) &&
    Object.keys(callerState).length > 0 &&
    !Object.hasOwn(callerState, SPLIT_VIEW_HISTORY_STATE_KEY)
  ) {
    return {
      ...callerState,
      [SPLIT_VIEW_HISTORY_STATE_KEY]: splitViewHistoryState,
    };
  }

  return {
    [SPLIT_VIEW_HISTORY_STATE_KEY]: {
      ...splitViewHistoryState,
      callerState: callerState ?? null,
    },
  };
};
