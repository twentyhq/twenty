import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { isRecordShowParentView } from '@/object-record/record-split-view/utils/isRecordShowParentView';
import { SPLIT_VIEW_HISTORY_STATE_KEY } from '@/object-record/record-split-view/constants/SplitViewHistoryStateKey';
import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';

export const parseSplitViewHistoryStateFromLocationState = (
  locationState: unknown,
): SplitViewHistoryState => {
  const savedSplitViewHistoryState = isPlainObject(locationState)
    ? locationState[SPLIT_VIEW_HISTORY_STATE_KEY]
    : undefined;
  if (!isPlainObject(savedSplitViewHistoryState)) {
    return {};
  }

  const savedParentViews = isPlainObject(savedSplitViewHistoryState.parentViews)
    ? savedSplitViewHistoryState.parentViews
    : undefined;

  return {
    ...(isNonEmptyString(savedSplitViewHistoryState.secondPaneRevealId) && {
      secondPaneRevealId: savedSplitViewHistoryState.secondPaneRevealId,
    }),
    ...(isNonEmptyString(savedSplitViewHistoryState.initialListPath) && {
      initialListPath: savedSplitViewHistoryState.initialListPath,
    }),
    ...(isNonEmptyString(
      savedSplitViewHistoryState.standaloneRecordPathname,
    ) && {
      standaloneRecordPathname:
        savedSplitViewHistoryState.standaloneRecordPathname,
    }),
    ...(isDefined(savedParentViews) && {
      parentViews: {
        ...(isRecordShowParentView(savedParentViews.first) && {
          first: savedParentViews.first,
        }),
        ...(isRecordShowParentView(savedParentViews.second) && {
          second: savedParentViews.second,
        }),
      },
    }),
  };
};
