import { type getDefaultStore } from 'jotai';

import { pageLayoutCurrentLayoutsComponentState } from '@/page-layout/states/pageLayoutCurrentLayoutsComponentState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutIsInitializedComponentState } from '@/page-layout/states/pageLayoutIsInitializedComponentState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { type PageLayout } from '@/page-layout/types/PageLayout';
import { convertPageLayoutToTabLayouts } from '@/page-layout/utils/convertPageLayoutToTabLayouts';
import { isPageLayoutEmpty } from '@/page-layout/utils/isPageLayoutEmpty';
import { setDashboardEditMode } from '@/page-layout/utils/setDashboardEditMode';
import { toDraftPageLayout } from '@/page-layout/utils/toDraftPageLayout';
import { PageLayoutType } from '~/generated-metadata/graphql';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const initializePageLayout = ({
  store,
  instanceId,
  pageLayout,
}: {
  store: ReturnType<typeof getDefaultStore>;
  instanceId: string;
  pageLayout: PageLayout;
}) => {
  const instance = { instanceId };
  const initialized =
    pageLayoutIsInitializedComponentState.atomFamily(instance);

  if (store.get(initialized)) {
    return;
  }

  const persisted = pageLayoutPersistedComponentState.atomFamily(instance);
  if (!isDeeplyEqual(pageLayout, store.get(persisted))) {
    store.set(persisted, pageLayout);
  }

  store.set(
    pageLayoutDraftComponentState.atomFamily(instance),
    toDraftPageLayout(pageLayout),
  );
  store.set(
    pageLayoutCurrentLayoutsComponentState.atomFamily(instance),
    convertPageLayoutToTabLayouts(pageLayout),
  );

  if (
    pageLayout.type === PageLayoutType.DASHBOARD &&
    isPageLayoutEmpty(pageLayout)
  ) {
    setDashboardEditMode({
      store,
      pageLayoutId: pageLayout.id,
      isEditing: true,
    });
  }
  store.set(initialized, true);
};
