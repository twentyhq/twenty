import { useRemoveRecordFilter } from '@/object-record/record-filter/hooks/useRemoveRecordFilter';
import { useSetChartDashboardFilterBinding } from '@/side-panel/pages/page-layout/hooks/useSetChartDashboardFilterBinding';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilterType } from '~/generated-metadata/graphql';

export const useConnectChartDashboardFilter = () => {
  const { closeDropdown } = useCloseDropdown();
  const { removeRecordFilter } = useRemoveRecordFilter();
  const { setChartDashboardFilterBinding } =
    useSetChartDashboardFilterBinding();

  const connectChartDashboardFilter = ({
    dropdownId,
    filterId,
    label,
    type,
    fieldMetadataId,
    selectedFilterId,
    recordFilterId,
  }: {
    dropdownId: string;
    filterId: string;
    label: string;
    type: PageLayoutFilterType;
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
      newFilter: { label, type },
    });

    if (!isConnected || !isDefined(recordFilterId)) {
      return;
    }

    removeRecordFilter({ recordFilterId });
  };

  return { connectChartDashboardFilter };
};
