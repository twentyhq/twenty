import { useRemoveRecordFilter } from '@/object-record/record-filter/hooks/useRemoveRecordFilter';
import { type DashboardFilterKind } from '@/page-layout/dashboard-filters/types/DashboardFilterKind';
import { useSetDashboardFilterBinding } from '@/side-panel/pages/page-layout/hooks/useSetDashboardFilterBinding';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { isDefined } from 'twenty-shared/utils';

export const useConnectDashboardFilter = () => {
  const { closeDropdown } = useCloseDropdown();
  const { removeRecordFilter } = useRemoveRecordFilter();
  const { setDashboardFilterBinding } = useSetDashboardFilterBinding();

  const connectDashboardFilter = ({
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
      setDashboardFilterBinding({
        filterId: selectedFilterId,
        fieldMetadataId: null,
      });
    }

    const isConnected = setDashboardFilterBinding({
      filterId,
      fieldMetadataId,
      newFilter: { label, ...filterKind },
    });

    if (!isConnected || !isDefined(recordFilterId)) {
      return;
    }

    removeRecordFilter({ recordFilterId });
  };

  return { connectDashboardFilter };
};
