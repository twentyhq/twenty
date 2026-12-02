import { SidePanelPages } from 'twenty-shared/types';
import { IconSearch } from 'twenty-ui/icon';

import { type SidePanelNavigationStackItem } from '@/side-panel/states/sidePanelNavigationStackState';
import { getSidePanelPageRemoval } from '@/side-panel/utils/getSidePanelPageRemoval';

it('keeps the page state when a previous history entry uses the same ID', () => {
  const page: SidePanelNavigationStackItem = {
    page: SidePanelPages.SearchRecords,
    pageTitle: 'Search',
    pageIcon: IconSearch,
    pageId: 'search',
  };
  const morphItemsByPage = new Map([
    [page.pageId, [{ recordId: 'person-1', objectMetadataId: 'person' }]],
  ]);

  const removal = getSidePanelPageRemoval({
    pageId: page.pageId,
    stack: [page, page],
    morphItemsByPage,
  });

  expect(removal).toMatchObject({
    type: 'remove',
    remainingItems: [page],
    remainingMorphItemsByPage: morphItemsByPage,
    shouldClearPageState: false,
    tabListId: undefined,
  });
});
