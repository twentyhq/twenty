import { atom, useAtomValue } from 'jotai';
import { useEffect } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useSidePanelHistory } from '@/side-panel/hooks/useSidePanelHistory';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';
import { useUpdateViewDraft } from '@/views/view-draft/hooks/useUpdateViewDraft';
import { viewDraftsState } from '@/views/view-draft/states/viewDraftsState';
import { viewSettingsPageComponentState } from '@/views/view-settings/states/viewSettingsPageComponentState';

const viewSettingsPagesAtom = atom((get) =>
  get(isSidePanelOpenedState.atom)
    ? get(sidePanelNavigationStackState.atom)
        .filter(({ page }) => page === SidePanelPages.ViewSettings)
        .map(({ pageId }) => {
          const viewSettingsPage = get(
            viewSettingsPageComponentState.atomFamily({ instanceId: pageId }),
          );

          return {
            pageId,
            viewId: viewSettingsPage?.viewId,
            isViewOpen:
              isDefined(viewSettingsPage) &&
              get(
                contextStoreCurrentViewIdComponentState.atomFamily({
                  instanceId: viewSettingsPage.contextStoreInstanceId,
                }),
              ) === viewSettingsPage.viewId,
          };
        })
    : [],
);

const abandonedViewDraftIdsAtom = atom((get) => {
  const editedViewIds = get(viewSettingsPagesAtom)
    .filter(({ isViewOpen }) => isViewOpen)
    .map(({ viewId }) => viewId);
  const isLayoutCustomizationModeEnabled = get(
    isLayoutCustomizationModeEnabledState.atom,
  );
  const persistedViews = get(persistedViewsSelector.atom);

  return Object.keys(get(viewDraftsState.atom)).filter((viewId) => {
    // The blue bar ends the drafts of the views it saves
    const isSavedByLayoutCustomization =
      isLayoutCustomizationModeEnabled &&
      persistedViews.some((view) => view.id === viewId && !view.isPrivate);

    return !isSavedByLayoutCustomization && !editedViewIds.includes(viewId);
  });
});

export const ViewSettingsCleanupEffect = () => {
  const viewSettingsPages = useAtomValue(viewSettingsPagesAtom);
  const abandonedViewDraftIds = useAtomValue(abandonedViewDraftIdsAtom);
  const { removeViewDrafts } = useUpdateViewDraft();
  const { removePageFromSidePanelHistory } = useSidePanelHistory();

  useEffect(() => {
    viewSettingsPages
      .filter(({ isViewOpen }) => !isViewOpen)
      .forEach(({ pageId }) => removePageFromSidePanelHistory(pageId));
  }, [removePageFromSidePanelHistory, viewSettingsPages]);

  useEffect(() => {
    if (abandonedViewDraftIds.length > 0) {
      removeViewDrafts(abandonedViewDraftIds);
    }
  }, [abandonedViewDraftIds, removeViewDrafts]);

  return null;
};
