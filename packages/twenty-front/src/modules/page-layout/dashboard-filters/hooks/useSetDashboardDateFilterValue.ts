import { useDashboardFilterOverridesState } from '@/page-layout/dashboard-filters/hooks/useDashboardFilterOverridesState';
import { getDashboardFilterOverridesWithValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesWithValue';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

export const useSetDashboardDateFilterValue = () => {
  const store = useStore();
  const pageLayoutPersistedState = useAtomComponentStateCallbackState(
    pageLayoutPersistedComponentState,
  );
  const [, setDashboardFilterOverrides] = useDashboardFilterOverridesState();

  const setDashboardDateFilterValue = useCallback(
    ({
      filterId,
      value,
    }: {
      filterId: string;
      value: PageLayoutFilterDefaultValue;
    }) => {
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
    [pageLayoutPersistedState, setDashboardFilterOverrides, store],
  );

  return { setDashboardDateFilterValue };
};
