import { useDashboardFilterOverridesState } from '@/page-layout/dashboard-filters/hooks/useDashboardFilterOverridesState';
import { useUpdateDraftDashboardDateFilter } from '@/page-layout/dashboard-filters/hooks/useUpdateDraftDashboardDateFilter';
import { getDashboardFilterOverridesWithValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesWithValue';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

export const useSetDashboardDateFilterValue = () => {
  const store = useStore();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const pageLayoutPersistedState = useAtomComponentStateCallbackState(
    pageLayoutPersistedComponentState,
  );
  const [, setDashboardFilterOverrides] = useDashboardFilterOverridesState();
  const { updateDraftDashboardDateFilter } =
    useUpdateDraftDashboardDateFilter();

  const setDashboardDateFilterValue = useCallback(
    ({
      filterId,
      value,
    }: {
      filterId: string;
      value: PageLayoutFilterDefaultValue;
    }) => {
      if (isPageLayoutInEditMode) {
        updateDraftDashboardDateFilter({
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
      updateDraftDashboardDateFilter,
    ],
  );

  return { setDashboardDateFilterValue };
};
