import { DashboardFilterValueChangeContext } from '@/page-layout/dashboard-filters/contexts/DashboardFilterValueChangeContext';
import { useDashboardFilterOverridesState } from '@/page-layout/dashboard-filters/hooks/useDashboardFilterOverridesState';
import { useUpdateDraftDashboardFilter } from '@/page-layout/dashboard-filters/hooks/useUpdateDraftDashboardFilter';
import { getDashboardFilterOverridesWithValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesWithValue';
import { getDashboardFilterValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterValue';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

export const useSetDashboardFilterValue = () => {
  const store = useStore();
  const onValueChange = useContext(DashboardFilterValueChangeContext);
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
      if (isDefined(onValueChange)) {
        onValueChange(value);
        return;
      }

      if (isPageLayoutInEditMode) {
        updateDraftDashboardFilter({
          filterId,
          edit: { defaultValue: value },
        });
        return;
      }

      const savedFilter = store
        .get(pageLayoutPersistedState)
        ?.filters?.find(({ id }) => id === filterId);

      setDashboardFilterOverrides((overrides) =>
        getDashboardFilterOverridesWithValue({
          overrides,
          filterId,
          value,
          savedValue: isDefined(savedFilter)
            ? getDashboardFilterValue(savedFilter)
            : undefined,
        }),
      );
    },
    [
      isPageLayoutInEditMode,
      onValueChange,
      pageLayoutPersistedState,
      setDashboardFilterOverrides,
      store,
      updateDraftDashboardFilter,
    ],
  );

  return { setDashboardFilterValue };
};
