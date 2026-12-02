import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { currentPageLayoutIdsSelector } from '@/page-layout/states/selectors/currentPageLayoutIdsSelector';
import { sidePanelDashboardPageLayoutIdsSelector } from '@/page-layout/states/selectors/sidePanelDashboardPageLayoutIdsSelector';
import { type getDefaultStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { fieldsWidgetEditorModeDraftComponentState } from '@/page-layout/states/fieldsWidgetEditorModeDraftComponentState';
import { fieldsWidgetEditorModePersistedComponentState } from '@/page-layout/states/fieldsWidgetEditorModePersistedComponentState';
import { fieldsWidgetGroupsDraftComponentState } from '@/page-layout/states/fieldsWidgetGroupsDraftComponentState';
import { fieldsWidgetGroupsPersistedComponentState } from '@/page-layout/states/fieldsWidgetGroupsPersistedComponentState';
import { fieldsWidgetUngroupedFieldsDraftComponentState } from '@/page-layout/states/fieldsWidgetUngroupedFieldsDraftComponentState';
import { fieldsWidgetUngroupedFieldsPersistedComponentState } from '@/page-layout/states/fieldsWidgetUngroupedFieldsPersistedComponentState';
import { hasInitializedFieldsWidgetGroupsDraftComponentState } from '@/page-layout/states/hasInitializedFieldsWidgetGroupsDraftComponentState';
import { pageLayoutCurrentLayoutsComponentState } from '@/page-layout/states/pageLayoutCurrentLayoutsComponentState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { pageLayoutIsInitializedComponentState } from '@/page-layout/states/pageLayoutIsInitializedComponentState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { convertPageLayoutToTabLayouts } from '@/page-layout/utils/convertPageLayoutToTabLayouts';
import { toDraftPageLayout } from '@/page-layout/utils/toDraftPageLayout';
import { isDashboardInEditModeFamilySelector } from '@/page-layout/states/selectors/isDashboardInEditModeFamilySelector';

const resetDepartedPageLayout = ({
  store,
  pageLayoutId,
}: {
  store: ReturnType<typeof getDefaultStore>;
  pageLayoutId: string;
}) => {
  const instance = { instanceId: pageLayoutId };
  const persistedLayout = store.get(
    pageLayoutPersistedComponentState.atomFamily(instance),
  );

  if (isDefined(persistedLayout)) {
    store.set(
      pageLayoutDraftComponentState.atomFamily(instance),
      toDraftPageLayout(persistedLayout),
    );
    store.set(
      pageLayoutCurrentLayoutsComponentState.atomFamily(instance),
      convertPageLayoutToTabLayouts(persistedLayout),
    );
  }

  store.set(
    isDashboardInEditModeFamilySelector.selectorFamily(pageLayoutId),
    false,
  );
  store.set(pageLayoutIsInitializedComponentState.atomFamily(instance), false);
  store.set(
    hasInitializedFieldsWidgetGroupsDraftComponentState.atomFamily(instance),
    {},
  );
  store.set(fieldsWidgetGroupsDraftComponentState.atomFamily(instance), {});
  store.set(fieldsWidgetGroupsPersistedComponentState.atomFamily(instance), {});
  store.set(
    fieldsWidgetUngroupedFieldsDraftComponentState.atomFamily(instance),
    {},
  );
  store.set(
    fieldsWidgetUngroupedFieldsPersistedComponentState.atomFamily(instance),
    {},
  );
  store.set(fieldsWidgetEditorModeDraftComponentState.atomFamily(instance), {});
  store.set(
    fieldsWidgetEditorModePersistedComponentState.atomFamily(instance),
    {},
  );
  store.set(pageLayoutEditingWidgetIdComponentState.atomFamily(instance), null);
};

export const resetDepartedPageLayouts = ({
  store,
  previousLayoutIds,
}: {
  store: ReturnType<typeof getDefaultStore>;
  previousLayoutIds: (string | null)[];
}) => {
  if (store.get(isLayoutCustomizationModeEnabledState.atom)) {
    return;
  }

  const { first, second } = store.get(currentPageLayoutIdsSelector.atom);
  const retainedLayoutIds = new Set([
    first,
    second,
    ...store.get(sidePanelDashboardPageLayoutIdsSelector.atom),
  ]);

  for (const pageLayoutId of new Set(previousLayoutIds)) {
    if (isDefined(pageLayoutId) && !retainedLayoutIds.has(pageLayoutId)) {
      resetDepartedPageLayout({ store, pageLayoutId });
    }
  }
};
