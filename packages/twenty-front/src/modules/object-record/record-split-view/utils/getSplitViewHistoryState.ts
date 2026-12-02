import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';
import { SPLIT_VIEW_HISTORY_STATE_KEY } from '@/object-record/record-split-view/constants/SplitViewHistoryStateKey';
import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';

const isRecordShowParentView = (
  value: unknown,
): value is RecordShowParentView =>
  isPlainObject(value) &&
  isNonEmptyString(value.parentViewComponentId) &&
  isNonEmptyString(value.parentViewObjectNameSingular) &&
  Array.isArray(value.parentViewFilters) &&
  Array.isArray(value.parentViewFilterGroups) &&
  Array.isArray(value.parentViewSorts);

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
