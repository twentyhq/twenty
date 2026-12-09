import { useSetChartDashboardDateFilterBinding } from '@/side-panel/pages/page-layout/hooks/useSetChartDashboardDateFilterBinding';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { isDefined } from 'twenty-shared/utils';

export const useConnectChartDashboardDateFilter = () => {
  const { closeDropdown } = useCloseDropdown();
  const { setChartDashboardDateFilterBinding } =
    useSetChartDashboardDateFilterBinding();

  const connectChartDashboardDateFilter = ({
    dropdownId,
    filterId,
    label,
    fieldMetadataId,
    selectedFilterId,
  }: {
    dropdownId: string;
    filterId: string;
    label: string;
    fieldMetadataId: string;
    selectedFilterId?: string;
  }) => {
    closeDropdown(dropdownId);

    if (filterId === selectedFilterId) {
      return false;
    }

    if (isDefined(selectedFilterId)) {
      setChartDashboardDateFilterBinding({
        filterId: selectedFilterId,
        fieldMetadataId: null,
      });
    }

    return setChartDashboardDateFilterBinding({
      filterId,
      fieldMetadataId,
      label,
    });
  };

  return { connectChartDashboardDateFilter };
};
