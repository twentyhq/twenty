import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { SidePanelPages } from 'twenty-shared/types';
import { IconPencil } from 'twenty-ui/icon';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { getRecordIndexIdForMainContextStore } from '@/object-record/record-index/utils/getRecordIndexIdForMainContextStore';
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
  const selectRecords = (contextStoreInstanceId: string) => {
    const instance = { instanceId: contextStoreInstanceId };
    store.set(
      contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily(
        instance,
      ),
      'person',
    );
    store.set(
      contextStoreCurrentViewIdComponentState.atomFamily(instance),
      'all',
    );
    const recordIndexId = getRecordIndexIdForMainContextStore({
      objectNamePlural: 'people',
      viewId: 'all',
      contextStoreInstanceId,
    });
    const selected = hasUserSelectedAllRecordsComponentState.atomFamily({
      instanceId: recordIndexId,
    });
    store.set(selected, true);
    return selected;
  };
  const mainSelection = selectRecords(MAIN_CONTEXT_STORE_INSTANCE_ID);
  const secondSelection = selectRecords(SPLIT_VIEW_SECOND_PANE_INSTANCE_ID);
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
