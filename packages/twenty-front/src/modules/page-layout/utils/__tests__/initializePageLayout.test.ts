import { createStore } from 'jotai';

import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import {
  makeDraft,
  makeTab,
} from '@/page-layout/testing/pageLayoutDraftFixtures';
import { getPageLayoutRendererInstanceIds } from '@/page-layout/utils/getPageLayoutRendererInstanceIds';
import { initializePageLayout } from '@/page-layout/utils/initializePageLayout';
import { PageLayoutType } from '~/generated-metadata/graphql';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';

it('keeps unsaved dashboard edits when another surface opens the dashboard', () => {
  const store = createStore();
  const pageLayout = {
    ...makeDraft([makeTab('home', [])]),
    id: 'sales',
    type: PageLayoutType.DASHBOARD,
    applicationId: 'app',
    universalIdentifier: 'sales',
    isSystemSideEffect: false,
    createdAt: MOCKED_DATE,
    updatedAt: MOCKED_DATE,
  };

  initializePageLayout({ store, instanceId: pageLayout.id, pageLayout });
  const draft = pageLayoutDraftComponentState.atomFamily({
    instanceId: pageLayout.id,
  });
  store.set(draft, (current) => ({ ...current, name: 'Unsaved name' }));

  const panel = getPageLayoutRendererInstanceIds({
    pageLayoutId: pageLayout.id,
    layoutType: pageLayout.type,
    surface: { type: 'side-panel', instanceId: 'panel' },
  });
  initializePageLayout({
    store,
    instanceId: panel.pageLayoutInstanceId,
    pageLayout,
  });
  expect(panel.pageLayoutInstanceId).toBe(pageLayout.id);
  expect(store.get(draft).name).toBe('Unsaved name');
  expect(panel.tabListInstanceId).toBe('sales-tab-list-panel');
});
