import { useStore } from 'jotai';
import { useCallback } from 'react';
import { findById, isDefined } from 'twenty-shared/utils';

import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';
import { type View } from '@/views/types/View';
import { type ViewField } from '@/views/types/ViewField';
import { type ViewFiltersAndSorts } from '@/views/types/ViewFiltersAndSorts';
import { type ViewGroup } from '@/views/types/ViewGroup';
import { EMPTY_VIEW_DRAFT } from '@/views/view-draft/constants/EmptyViewDraft';
import { savingViewDraftIdsState } from '@/views/view-draft/states/savingViewDraftIdsState';
import { viewDraftsState } from '@/views/view-draft/states/viewDraftsState';
import {
  type ViewDisplaySettings,
  type ViewDraft,
} from '@/views/view-draft/types/ViewDraft';
import { removeViewFieldInViewDraft } from '@/views/view-draft/utils/removeViewFieldInViewDraft';
import { setSettingsInViewDraft } from '@/views/view-draft/utils/setSettingsInViewDraft';
import { setViewFieldsInViewDraft } from '@/views/view-draft/utils/setViewFieldsInViewDraft';
import { setViewGroupsInViewDraft } from '@/views/view-draft/utils/setViewGroupsInViewDraft';

export const useUpdateViewDraft = () => {
  const store = useStore();

  const startViewDraft = useCallback(
    (viewId: string) => {
      store.set(viewDraftsState.atom, (viewDrafts) =>
        viewId in viewDrafts
          ? viewDrafts
          : { ...viewDrafts, [viewId]: EMPTY_VIEW_DRAFT },
      );
    },
    [store],
  );

  const removeViewDrafts = useCallback(
    (viewIds: string[]) => {
      store.set(viewDraftsState.atom, (viewDrafts) =>
        viewIds.some((viewId) => viewId in viewDrafts)
          ? Object.fromEntries(
              Object.entries(viewDrafts).filter(
                ([viewId]) => !viewIds.includes(viewId),
              ),
            )
          : viewDrafts,
      );
    },
    [store],
  );

  const updateViewDraft = useCallback(
    ({
      viewId,
      update,
    }: {
      viewId: string;
      update: (params: { view: View; viewDraft: ViewDraft }) => ViewDraft;
    }) => {
      const view = store
        .get(persistedViewsSelector.atom)
        .find(findById(viewId));

      if (!isDefined(view)) {
        return;
      }

      store.set(viewDraftsState.atom, (viewDrafts) => ({
        ...viewDrafts,
        [viewId]: update({
          view,
          viewDraft: viewDrafts[viewId] ?? EMPTY_VIEW_DRAFT,
        }),
      }));
    },
    [store],
  );

  const setViewDraftSettings = useCallback(
    ({
      viewId,
      settings,
    }: {
      viewId: string;
      settings: Partial<ViewDisplaySettings>;
    }) =>
      updateViewDraft({
        viewId,
        update: ({ view, viewDraft }) =>
          setSettingsInViewDraft({
            view,
            viewDraft,
            settings,
            fieldMetadataItems: store.get(
              flattenedFieldMetadataItemsSelector.atom,
            ),
          }),
      }),
    [store, updateViewDraft],
  );

  const setViewDraftFields = useCallback(
    ({ viewId, viewFields }: { viewId: string; viewFields: ViewField[] }) =>
      updateViewDraft({
        viewId,
        update: ({ view, viewDraft }) =>
          setViewFieldsInViewDraft({
            view,
            viewDraft,
            viewFields,
            shouldKeepTouchedProperties: store
              .get(savingViewDraftIdsState.atom)
              .includes(viewId),
          }),
      }),
    [store, updateViewDraft],
  );

  const removeViewDraftField = useCallback(
    ({ viewId, viewFieldId }: { viewId: string; viewFieldId: string }) =>
      updateViewDraft({
        viewId,
        update: ({ view, viewDraft }) =>
          removeViewFieldInViewDraft({ view, viewDraft, viewFieldId }),
      }),
    [updateViewDraft],
  );

  const setViewDraftGroups = useCallback(
    ({ viewId, viewGroups }: { viewId: string; viewGroups: ViewGroup[] }) =>
      updateViewDraft({
        viewId,
        update: ({ view, viewDraft }) =>
          setViewGroupsInViewDraft({ view, viewDraft, viewGroups }),
      }),
    [updateViewDraft],
  );

  const setViewDraftFiltersAndSorts = useCallback(
    ({
      viewId,
      filtersAndSorts,
    }: {
      viewId: string;
      filtersAndSorts: ViewFiltersAndSorts;
    }) =>
      updateViewDraft({
        viewId,
        update: ({ viewDraft }) => ({ ...viewDraft, filtersAndSorts }),
      }),
    [updateViewDraft],
  );

  return {
    startViewDraft,
    removeViewDrafts,
    setViewDraftSettings,
    setViewDraftFields,
    removeViewDraftField,
    setViewDraftGroups,
    setViewDraftFiltersAndSorts,
  };
};
