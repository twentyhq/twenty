import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { fieldsWidgetEditorModeDraftComponentState } from '@/page-layout/states/fieldsWidgetEditorModeDraftComponentState';
import { fieldsWidgetGroupsDraftComponentState } from '@/page-layout/states/fieldsWidgetGroupsDraftComponentState';
import { fieldsWidgetUngroupedFieldsDraftComponentState } from '@/page-layout/states/fieldsWidgetUngroupedFieldsDraftComponentState';
import { hasInitializedFieldsWidgetGroupsDraftComponentState } from '@/page-layout/states/hasInitializedFieldsWidgetGroupsDraftComponentState';
import { isDashboardInEditModeFamilySelector } from '@/page-layout/states/selectors/isDashboardInEditModeFamilySelector';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useStore } from 'jotai';
import { useCallback } from 'react';

export const useSetIsPageLayoutInEditMode = (pageLayoutIdFromProps: string) => {
  const pageLayoutId = useAvailableComponentInstanceIdOrThrow(
    PageLayoutComponentInstanceContext,
    pageLayoutIdFromProps,
  );

  const store = useStore();

  const setIsPageLayoutInEditMode = useCallback(
    (value: boolean) => {
      const dashboardEditMode =
        isDashboardInEditModeFamilySelector.selectorFamily(pageLayoutId);
      const isLayoutCustomizationModeEnabled = store.get(
        isLayoutCustomizationModeEnabledState.atom,
      );

      if (
        value &&
        (isLayoutCustomizationModeEnabled || store.get(dashboardEditMode))
      ) {
        return;
      }

      const instance = { instanceId: pageLayoutId };
      store.set(
        pageLayoutEditingWidgetIdComponentState.atomFamily(instance),
        null,
      );

      if (value) {
        store.set(
          fieldsWidgetGroupsDraftComponentState.atomFamily(instance),
          {},
        );
        store.set(
          fieldsWidgetUngroupedFieldsDraftComponentState.atomFamily(instance),
          {},
        );
        store.set(
          fieldsWidgetEditorModeDraftComponentState.atomFamily(instance),
          {},
        );
        store.set(
          hasInitializedFieldsWidgetGroupsDraftComponentState.atomFamily(
            instance,
          ),
          {},
        );
      }

      store.set(dashboardEditMode, value);
    },
    [pageLayoutId, store],
  );

  return { setIsPageLayoutInEditMode };
};
