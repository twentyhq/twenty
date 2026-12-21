import { findById, isDefined } from 'twenty-shared/utils';

import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';
import { viewDraftsState } from '@/views/view-draft/states/viewDraftsState';
import { viewListDraftState } from '@/views/view-draft/states/viewListDraftState';
import { isViewDraftDirty } from '@/views/view-draft/utils/isViewDraftDirty';

export const hasUnsavedViewDraftsSelector = createAtomSelector<boolean>({
  key: 'hasUnsavedViewDraftsSelector',
  get: ({ get }) => {
    const { positionByViewId, deletedViewIds, createdViewIds } =
      get(viewListDraftState);

    if (deletedViewIds.length > 0 || createdViewIds.length > 0) {
      return true;
    }

    const persistedViews = get(persistedViewsSelector);

    const hasReorderedViews = Object.entries(positionByViewId).some(
      ([viewId, position]) => {
        const view = persistedViews.find(findById(viewId));

        return isDefined(view) && view.position !== position;
      },
    );

    return (
      hasReorderedViews ||
      Object.entries(get(viewDraftsState)).some(([viewId, viewDraft]) => {
        const view = persistedViews.find(findById(viewId));

        return isDefined(view) && isViewDraftDirty({ view, viewDraft });
      })
    );
  },
});
