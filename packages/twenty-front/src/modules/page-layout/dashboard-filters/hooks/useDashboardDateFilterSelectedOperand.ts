import { useDashboardDateFilter } from '@/page-layout/dashboard-filters/hooks/useDashboardDateFilter';
import { dashboardDateFilterPendingOperandComponentFamilyState } from '@/page-layout/dashboard-filters/states/dashboardDateFilterPendingOperandComponentFamilyState';
import { useAtomComponentFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyStateValue';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

export const useDashboardDateFilterSelectedOperand = (filterId: string) => {
  const dateFilter = useDashboardDateFilter(filterId);
  const dashboardDateFilterPendingOperand = useAtomComponentFamilyStateValue(
    dashboardDateFilterPendingOperandComponentFamilyState,
    filterId,
  );

  return (
    dashboardDateFilterPendingOperand ??
    dateFilter?.value?.operand ??
    ViewFilterOperand.IS
  );
};
