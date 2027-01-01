import { useResetDashboardFilters } from '@/page-layout/dashboard-filters/hooks/useResetDashboardFilters';
import { useLingui } from '@lingui/react/macro';
import { LightButton } from 'twenty-ui/components/input';

type DashboardFiltersResetButtonProps = {
  filterIds: string[];
};

export const DashboardFiltersResetButton = ({
  filterIds,
}: DashboardFiltersResetButtonProps) => {
  const { t } = useLingui();
  const { resettableFilterCount, resetDashboardFilters } =
    useResetDashboardFilters(filterIds);

  if (resettableFilterCount < 2) {
    return null;
  }

  return (
    <LightButton emphasis="subtle" onClick={resetDashboardFilters}>
      {t`Reset all`}
    </LightButton>
  );
};
