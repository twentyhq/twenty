import { isDefined } from 'twenty-shared/utils';

import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';
import { type ViewWithRelations } from '@/views/types/ViewWithRelations';
import { viewDraftsState } from '@/views/view-draft/states/viewDraftsState';
import { viewListDraftState } from '@/views/view-draft/states/viewListDraftState';
import { applyViewDraftToView } from '@/views/view-draft/utils/applyViewDraftToView';
import { applyViewListDraftToViews } from '@/views/view-draft/utils/applyViewListDraftToViews';
import { isViewDraftEmpty } from '@/views/view-draft/utils/isViewDraftEmpty';

export const viewsSelector = createAtomSelector<ViewWithRelations[]>({
  key: 'viewsSelector',
  get: ({ get }) => {
    const viewDrafts = get(viewDraftsState);

    const views = applyViewListDraftToViews({
      views: get(persistedViewsSelector),
      viewListDraft: get(viewListDraftState),
    });

    if (Object.values(viewDrafts).every(isViewDraftEmpty)) {
      return views;
    }

    return views.map((view) => {
      const viewDraft = viewDrafts[view.id];

      return isDefined(viewDraft) && !isViewDraftEmpty(viewDraft)
        ? applyViewDraftToView({ view, viewDraft })
        : view;
    });
  },
});
