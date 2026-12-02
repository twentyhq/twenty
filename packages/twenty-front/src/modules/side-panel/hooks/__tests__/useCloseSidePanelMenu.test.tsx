import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { SidePanelPages } from 'twenty-shared/types';
import { IconPencil } from 'twenty-ui/icon';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { useCloseSidePanelMenu } from '@/side-panel/hooks/useCloseSidePanelMenu';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { emitSidePanelCloseEvent } from '@/ui/layout/side-panel/utils/emitSidePanelCloseEvent';

it('clears only the record selection for the pane being edited when the panel closes', async () => {
  const store = createStore();
  store.set(metadataStoreState.atomFamily('objectMetadataItems'), {
    current: [{ id: 'person', nameSingular: 'person', namePlural: 'people' }],
    draft: [],
    status: 'up-to-date',
  });
  for (const instanceId of [
    MAIN_CONTEXT_STORE_INSTANCE_ID,
    SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
  ]) {
    store.set(
      contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily({
        instanceId,
      }),
      'person',
    );
    store.set(
      contextStoreCurrentViewIdComponentState.atomFamily({ instanceId }),
      'all',
    );
  }
  const mainSelection = hasUserSelectedAllRecordsComponentState.atomFamily({
    instanceId: 'people-all',
  });
  const secondSelection = hasUserSelectedAllRecordsComponentState.atomFamily({
    instanceId: 'people-all-split-view-second-pane',
  });
  store.set(mainSelection, true);
  store.set(secondSelection, true);
  store.set(isLayoutCustomizationModeEnabledState.atom, true);
  store.set(isSidePanelOpenedState.atom, true);

  const { result } = renderHook(useCloseSidePanelMenu, {
    wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
  });
  const { closeSidePanelMenu } = result.current;

  await act(async () => {
    store.set(sidePanelNavigationStackState.atom, [
      {
        page: SidePanelPages.CommandMenuEdit,
        pageTitle: 'Edit actions',
        pageIcon: IconPencil,
        pageId: 'editor',
        commandMenuEditPane: 'second',
      },
    ]);
    const closed = closeSidePanelMenu();
    emitSidePanelCloseEvent();
    await closed;
  });

  expect(store.get(secondSelection)).toBe(false);
  expect(store.get(mainSelection)).toBe(true);
});
