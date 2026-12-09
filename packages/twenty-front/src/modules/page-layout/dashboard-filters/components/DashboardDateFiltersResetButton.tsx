import { useDashboardFilterOverridesState } from '@/page-layout/dashboard-filters/hooks/useDashboardFilterOverridesState';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { LightButton } from 'twenty-ui/components/input';

type DashboardDateFiltersResetButtonProps = {
  filterIds: string[];
};

export const DashboardDateFiltersResetButton = ({
  filterIds,
}: DashboardDateFiltersResetButtonProps) => {
  const { t } = useLingui();
  const [dashboardFilterOverrides, setDashboardFilterOverrides] =
    useDashboardFilterOverridesState();

  const hasOverrides = filterIds.some((filterId) =>
    isDefined(dashboardFilterOverrides[filterId]),
  );

  if (!hasOverrides) {
    return null;
  }

  const handleClick = () => {
    setDashboardFilterOverrides((overrides) =>
      Object.fromEntries(
        Object.entries(overrides).filter(
          ([filterId]) => !filterIds.includes(filterId),
        ),
      ),
    );
  };

  return (
    <LightButton emphasis="subtle" onClick={handleClick}>
      {t`Reset`}
    </LightButton>
  );
};
