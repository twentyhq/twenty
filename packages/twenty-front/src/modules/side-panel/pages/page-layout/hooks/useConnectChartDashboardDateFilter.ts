import { useRemoveRecordFilter } from '@/object-record/record-filter/hooks/useRemoveRecordFilter';
import { useSetChartDashboardDateFilterBinding } from '@/side-panel/pages/page-layout/hooks/useSetChartDashboardDateFilterBinding';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { isDefined } from 'twenty-shared/utils';

export const useConnectChartDashboardDateFilter = () => {
  const { closeDropdown } = useCloseDropdown();
  const { removeRecordFilter } = useRemoveRecordFilter();
  const { setChartDashboardDateFilterBinding } =
    useSetChartDashboardDateFilterBinding();

  const connectChartDashboardDateFilter = ({
    dropdownId,
    filterId,
    label,
    fieldMetadataId,
    selectedFilterId,
    recordFilterId,
  }: {
    dropdownId: string;
    filterId: string;
    label: string;
    fieldMetadataId: string;
    selectedFilterId?: string;
    recordFilterId?: string;
  }) => {
    closeDropdown(dropdownId);

    const isAnotherFilter = filterId !== selectedFilterId;

    if (isAnotherFilter && isDefined(selectedFilterId)) {
      setChartDashboardDateFilterBinding({
        filterId: selectedFilterId,
        fieldMetadataId: null,
      });
    }

    if (isAnotherFilter) {
      setChartDashboardDateFilterBinding({ filterId, fieldMetadataId, label });
    }

    if (isDefined(recordFilterId)) {
      removeRecordFilter({ recordFilterId });
    }
  };

  return { connectChartDashboardDateFilter };
};
