import { useSetViewerDashboardDateFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetViewerDashboardDateFilterValue';
import { useUpdateDraftDashboardDateFilter } from '@/page-layout/dashboard-filters/hooks/useUpdateDraftDashboardDateFilter';
import { type DashboardDateFilterValue } from '@/page-layout/dashboard-filters/types/DashboardDateFilterValue';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';

export const useSetDashboardDateFilterValue = () => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const { updateDraftDashboardDateFilter } =
    useUpdateDraftDashboardDateFilter();
  const { setViewerDashboardDateFilterValue } =
    useSetViewerDashboardDateFilterValue();

  const setDashboardDateFilterValue = ({
    filterId,
    value,
  }: {
    filterId: string;
    value: DashboardDateFilterValue | null;
  }) => {
    if (isPageLayoutInEditMode) {
      updateDraftDashboardDateFilter({
        filterId,
        edit: { defaultValue: value },
      });
      return;
    }

    setViewerDashboardDateFilterValue({ filterId, value });
  };

  return { setDashboardDateFilterValue };
};
