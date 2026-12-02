import { createStore } from 'jotai';
import { SidePanelPages } from 'twenty-shared/types';
import { IconPencil } from 'twenty-ui/icon';

import { currentWorkspacePathnameState } from '@/app/routing/states/currentWorkspacePathnameState';
import { commandMenuEditTargetSelector } from '@/command-menu-item/edit/states/commandMenuEditTargetSelector';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { PageLayoutType } from '~/generated-metadata/graphql';

const editSecondPane = {
  page: SidePanelPages.CommandMenuEdit as const,
  pageTitle: 'Edit actions',
  pageIcon: IconPencil,
  pageId: 'edit-actions',
  commandMenuEditPane: 'second' as const,
};

describe('commandMenuEditTargetSelector', () => {
  it('targets the second list until another panel page becomes active', () => {
    const store = createStore();
    store.set(
      currentWorkspacePathnameState.atom,
      '/object/company/acme/split/objects/people',
    );
    store.set(sidePanelNavigationStackState.atom, [editSecondPane]);

    expect(store.get(commandMenuEditTargetSelector.atom)).toEqual({
      contextStoreInstanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
      pane: 'second',
      pageLayoutId: null,
    });

    store.set(sidePanelNavigationStackState.atom, [
      ...store.get(sidePanelNavigationStackState.atom),
      {
        pageTitle: 'Search',
        pageIcon: IconPencil,
        pageId: 'search',
        page: SidePanelPages.SearchRecords,
      },
    ]);

    expect(store.get(commandMenuEditTargetSelector.atom)).toBeNull();
  });

  it('updates the open editor when its record layout metadata arrives and changes', () => {
    const store = createStore();
    store.set(
      currentWorkspacePathnameState.atom,
      '/objects/companies/split/object/person/person-id',
    );
    store.set(metadataStoreState.atomFamily('objectMetadataItems'), {
      current: [{ id: 'person-metadata-id', nameSingular: 'person' }],
      draft: [],
      status: 'up-to-date',
    });
    store.set(sidePanelNavigationStackState.atom, [editSecondPane]);

    expect(
      store.get(commandMenuEditTargetSelector.atom)?.pageLayoutId,
    ).toBeNull();

    for (const id of ['first-layout', 'replacement-layout']) {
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
      });

      expect(store.get(commandMenuEditTargetSelector.atom)?.pageLayoutId).toBe(
        id,
      );
    }
  });
});
