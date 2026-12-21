import { atom, useAtomValue } from 'jotai';
import { findById, isDefined } from 'twenty-shared/utils';

import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';
import { viewDraftsState } from '@/views/view-draft/states/viewDraftsState';
import { viewListDraftState } from '@/views/view-draft/states/viewListDraftState';
import { isViewDraftDirty } from '@/views/view-draft/utils/isViewDraftDirty';

const isLayoutCustomizationViewDraftDirtyAtom = atom((get) => {
  const { positionByViewId, deletedViewIds, createdViewIds } = get(
    viewListDraftState.atom,
  );

  if (deletedViewIds.length > 0 || createdViewIds.length > 0) {
    return true;
  }

  const persistedViews = get(persistedViewsSelector.atom);

  const hasReorderedViews = Object.entries(positionByViewId).some(
    ([viewId, position]) =>
      persistedViews.find(findById(viewId))?.position !== position,
  );

  return (
    hasReorderedViews ||
    Object.entries(get(viewDraftsState.atom)).some(([viewId, viewDraft]) => {
      const view = persistedViews.find(findById(viewId));

      return (
        isDefined(view) &&
        !view.isPrivate &&
        isViewDraftDirty({ view, viewDraft })
      );
    })
  );
});

export const useIsLayoutCustomizationViewDraftDirty = () =>
  useAtomValue(isLayoutCustomizationViewDraftDirtyAtom);
