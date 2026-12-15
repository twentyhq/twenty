import { useDashboardFilterOverridesState } from '@/page-layout/dashboard-filters/hooks/useDashboardFilterOverridesState';
import { useUpdateDraftDashboardFilter } from '@/page-layout/dashboard-filters/hooks/useUpdateDraftDashboardFilter';
import { getDashboardFilterOverridesWithValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesWithValue';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

export const useSetDashboardFilterValue = () => {
  const store = useStore();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const pageLayoutPersistedState = useAtomComponentStateCallbackState(
    pageLayoutPersistedComponentState,
  );
  const [, setDashboardFilterOverrides] = useDashboardFilterOverridesState();
  const { updateDraftDashboardFilter } = useUpdateDraftDashboardFilter();

  const setDashboardFilterValue = useCallback(
    ({
      filterId,
      value,
    }: {
      filterId: string;
      value: PageLayoutFilterDefaultValue;
    }) => {
      if (isPageLayoutInEditMode) {
        updateDraftDashboardFilter({
          filterId,
          edit: { defaultValue: value },
        });
        return;
      }

      const savedValue = store
        .get(pageLayoutPersistedState)
        ?.filters?.find(({ id }) => id === filterId)?.defaultValue;

      setDashboardFilterOverrides((overrides) =>
        getDashboardFilterOverridesWithValue({
          overrides,
          filterId,
          value,
          savedValue,
        }),
      );
    },
    [
      isPageLayoutInEditMode,
      pageLayoutPersistedState,
      setDashboardFilterOverrides,
      store,
      updateDraftDashboardFilter,
    ],
  );

  return { setDashboardFilterValue };
};
