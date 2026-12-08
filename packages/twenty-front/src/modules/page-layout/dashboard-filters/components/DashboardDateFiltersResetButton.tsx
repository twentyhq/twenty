import { useResetViewerDashboardDateFilterValues } from '@/page-layout/dashboard-filters/hooks/useResetViewerDashboardDateFilterValues';
import { dashboardFilterOverridesComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardFilterOverridesComponentSelector';
import { dashboardViewerDateFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardViewerDateFiltersComponentSelector';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useLingui } from '@lingui/react/macro';
import { isUndefined } from '@sniptt/guards';
import { LightButton } from 'twenty-ui/components/input';

export const DashboardDateFiltersResetButton = () => {
  const { t } = useLingui();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const overrides = useAtomComponentSelectorValue(
    dashboardFilterOverridesComponentSelector,
  );
  const viewerDateFilters = useAtomComponentSelectorValue(
    dashboardViewerDateFiltersComponentSelector,
  );
  const { resetViewerDashboardDateFilterValues } =
    useResetViewerDashboardDateFilterValues();

  const hasOverrides = viewerDateFilters.some(
    ({ id }) => !isUndefined(overrides?.[id]),
  );

  if (isPageLayoutInEditMode || !hasOverrides) {
    return null;
  }

  return (
    <LightButton
      emphasis="subtle"
      onClick={resetViewerDashboardDateFilterValues}
    >
      {t`Reset`}
    </LightButton>
  );
};
