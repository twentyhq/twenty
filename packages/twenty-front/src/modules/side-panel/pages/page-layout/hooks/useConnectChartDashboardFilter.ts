import { useRemoveRecordFilter } from '@/object-record/record-filter/hooks/useRemoveRecordFilter';
import { useSetChartDashboardFilterBinding } from '@/side-panel/pages/page-layout/hooks/useSetChartDashboardFilterBinding';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { isDefined } from 'twenty-shared/utils';
import { type DashboardFilterKind } from '@/page-layout/dashboard-filters/utils/getDashboardFilterKindForField';

export const useConnectChartDashboardFilter = () => {
  const { closeDropdown } = useCloseDropdown();
  const { removeRecordFilter } = useRemoveRecordFilter();
  const { setChartDashboardFilterBinding } =
    useSetChartDashboardFilterBinding();

  const connectChartDashboardFilter = ({
    dropdownId,
    filterId,
    label,
    filterKind,
    fieldMetadataId,
    selectedFilterId,
    recordFilterId,
  }: {
    dropdownId: string;
    filterId: string;
    label: string;
    filterKind: DashboardFilterKind;
    fieldMetadataId: string;
    selectedFilterId?: string;
    recordFilterId?: string;
  }) => {
    closeDropdown(dropdownId);

    if (filterId === selectedFilterId) {
      return;
    }

    if (isDefined(selectedFilterId)) {
      setChartDashboardFilterBinding({
        filterId: selectedFilterId,
        fieldMetadataId: null,
      });
    }

    const isConnected = setChartDashboardFilterBinding({
      filterId,
      fieldMetadataId,
      newFilter: { label, ...filterKind },
    });

    if (!isConnected || !isDefined(recordFilterId)) {
      return;
    }

    removeRecordFilter({ recordFilterId });
  };

  return { connectChartDashboardFilter };
};
