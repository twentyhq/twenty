import { type getDefaultStore } from 'jotai';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { fieldsWidgetEditorModeDraftComponentState } from '@/page-layout/states/fieldsWidgetEditorModeDraftComponentState';
import { currentPageLayoutIdState } from '@/page-layout/states/currentPageLayoutIdState';
import { fieldsWidgetGroupsDraftComponentState } from '@/page-layout/states/fieldsWidgetGroupsDraftComponentState';
import { fieldsWidgetUngroupedFieldsDraftComponentState } from '@/page-layout/states/fieldsWidgetUngroupedFieldsDraftComponentState';
import { hasInitializedFieldsWidgetGroupsDraftComponentState } from '@/page-layout/states/hasInitializedFieldsWidgetGroupsDraftComponentState';
import { isDashboardInEditModeFamilySelector } from '@/page-layout/states/selectors/isDashboardInEditModeFamilySelector';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';

export const setDashboardEditMode = ({
  store,
  pageLayoutId,
  isEditing,
}: {
  store: ReturnType<typeof getDefaultStore>;
  pageLayoutId: string;
  isEditing: boolean;
}) => {
  const dashboardEditMode =
    isDashboardInEditModeFamilySelector.selectorFamily(pageLayoutId);
  const isLayoutCustomizationModeEnabled = store.get(
    isLayoutCustomizationModeEnabledState.atom,
  );

  if (
    isEditing &&
    (isLayoutCustomizationModeEnabled || store.get(dashboardEditMode))
  ) {
    return;
  }

  const instance = { instanceId: pageLayoutId };
  store.set(pageLayoutEditingWidgetIdComponentState.atomFamily(instance), null);

  if (isEditing) {
    store.set(currentPageLayoutIdState.atom, pageLayoutId);
    store.set(fieldsWidgetGroupsDraftComponentState.atomFamily(instance), {});
    store.set(
      fieldsWidgetUngroupedFieldsDraftComponentState.atomFamily(instance),
      {},
    );
    store.set(
      fieldsWidgetEditorModeDraftComponentState.atomFamily(instance),
      {},
    );
    store.set(
      hasInitializedFieldsWidgetGroupsDraftComponentState.atomFamily(instance),
      {},
    );
  }

  store.set(dashboardEditMode, isEditing);
};
