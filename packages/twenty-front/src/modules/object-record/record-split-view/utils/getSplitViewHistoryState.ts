import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { isRecordShowParentView } from '@/object-record/record-split-view/utils/isRecordShowParentView';
import { SPLIT_VIEW_HISTORY_STATE_KEY } from '@/object-record/record-split-view/constants/SplitViewHistoryStateKey';
import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';

export const getSplitViewHistoryState = (
  locationState: unknown,
): SplitViewHistoryState => {
  const saved = isPlainObject(locationState)
    ? locationState[SPLIT_VIEW_HISTORY_STATE_KEY]
    : undefined;
  if (!isPlainObject(saved)) {
    return {};
  }

  const views = isPlainObject(saved.parentViews)
    ? saved.parentViews
    : undefined;

  return {
    ...(isNonEmptyString(saved.secondPaneRevealId) && {
      secondPaneRevealId: saved.secondPaneRevealId,
    }),
    ...(isNonEmptyString(saved.initialListPath) && {
      initialListPath: saved.initialListPath,
    }),
    ...(isNonEmptyString(saved.standaloneRecordPathname) && {
      standaloneRecordPathname: saved.standaloneRecordPathname,
    }),
    ...(isDefined(views) && {
      parentViews: {
        ...(isRecordShowParentView(views.first) && { first: views.first }),
        ...(isRecordShowParentView(views.second) && { second: views.second }),
      },
    }),
  };
};
