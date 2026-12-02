import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type PropsWithChildren } from 'react';
import { ContextStorePageType, SidePanelPages } from 'twenty-shared/types';
import { IconPencil } from 'twenty-ui/icon';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { PageLayoutIdContext } from '@/page-layout/contexts/PageLayoutIdContext';
import { currentPageLayoutPathnameState } from '@/page-layout/states/currentPageLayoutPathnameState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { PageLayoutType } from '~/generated-metadata/graphql';
import { usePageLayoutIdForCommands } from '@/page-layout/hooks/usePageLayoutIdForCommands';
import { SidePanelContainer } from '@/side-panel/components/SidePanelContainer';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

const renderContext = (store: ReturnType<typeof createStore>) => {
  const wrapper = ({ children }: PropsWithChildren) => (
    <Provider store={store}>
      <PageLayoutIdContext.Provider value="primary-record-layout">
        <SidePanelContainer>{children}</SidePanelContainer>
      </PageLayoutIdContext.Provider>
    </Provider>
  );
  return renderHook(
    () => ({
      contextStoreInstanceId: useContextStoreInstanceId(),
      pageType: useAtomComponentStateValue(
        contextStoreCurrentPageTypeComponentState,
      ),
      pageLayoutId: usePageLayoutIdForCommands(),
    }),
    { wrapper },
  );
};

const editSecondPane = {
  page: SidePanelPages.CommandMenuEdit as const,
  pageTitle: 'Edit actions',
  pageIcon: IconPencil,
  pageId: 'edit-actions',
  commandMenuEditPane: 'second' as const,
};

describe('SidePanelContainer', () => {
  it('uses the second list as the action editor’s context and restores the main record for other pages', () => {
    const store = createStore();
    store.set(
      contextStoreCurrentPageTypeComponentState.atomFamily({
        instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
      }),
      ContextStorePageType.Record,
    );
    store.set(
      contextStoreCurrentPageTypeComponentState.atomFamily({
        instanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
      }),
      ContextStorePageType.Index,
    );
    store.set(
      currentPageLayoutPathnameState.atom,
      '/object/company/acme/split/objects/people',
    );
    store.set(sidePanelNavigationStackState.atom, [editSecondPane]);
    const { result } = renderContext(store);

    expect(result.current).toEqual({
      contextStoreInstanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
      pageType: ContextStorePageType.Index,
      pageLayoutId: null,
    });

    act(() =>
      store.set(sidePanelNavigationStackState.atom, [
        ...store.get(sidePanelNavigationStackState.atom),
        {
          pageTitle: 'Search',
          pageIcon: IconPencil,
          pageId: 'search',
          page: SidePanelPages.SearchRecords,
        },
      ]),
    );

    expect(result.current).toEqual({
      contextStoreInstanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
      pageType: ContextStorePageType.Record,
      pageLayoutId: 'primary-record-layout',
    });
  });

  it('updates the open editor when its record layout metadata arrives and changes', () => {
    const store = createStore();
    store.set(
      currentPageLayoutPathnameState.atom,
      '/objects/companies/split/object/person/person-id',
    );
    store.set(metadataStoreState.atomFamily('objectMetadataItems'), {
      current: [{ id: 'person-metadata-id', nameSingular: 'person' }],
      draft: [],
      status: 'up-to-date',
    });
    store.set(sidePanelNavigationStackState.atom, [editSecondPane]);
    const { result } = renderContext(store);

    expect(result.current.pageLayoutId).toBeNull();

    for (const id of ['first-layout', 'replacement-layout']) {
      act(() =>
        store.set(metadataStoreState.atomFamily('pageLayouts'), {
          current: [
            {
              id,
              objectMetadataId: 'person-metadata-id',
              type: PageLayoutType.RECORD_PAGE,
            },
          ],
          draft: [],
          status: 'up-to-date',
        }),
      );

      expect(result.current.pageLayoutId).toBe(id);
    }
  });
});
