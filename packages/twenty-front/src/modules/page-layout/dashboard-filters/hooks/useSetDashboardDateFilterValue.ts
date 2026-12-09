import { useDashboardFilterOverridesState } from '@/page-layout/dashboard-filters/hooks/useDashboardFilterOverridesState';
import { getDashboardFilterOverridesWithValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesWithValue';
import { useCurrentPageLayoutOrThrow } from '@/page-layout/hooks/useCurrentPageLayoutOrThrow';
import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

export const useSetDashboardDateFilterValue = () => {
  const { currentPageLayout } = useCurrentPageLayoutOrThrow();
  const [, setDashboardFilterOverrides] = useDashboardFilterOverridesState();

  const setDashboardDateFilterValue = ({
    filterId,
    value,
  }: {
    filterId: string;
    value: PageLayoutFilterDefaultValue;
  }) => {
    setDashboardFilterOverrides((overrides) =>
      getDashboardFilterOverridesWithValue({
        overrides,
        filterId,
        value,
        savedValue: currentPageLayout.filters?.find(({ id }) => id === filterId)
          ?.defaultValue,
      }),
    );
  };

  return { setDashboardDateFilterValue };
};
