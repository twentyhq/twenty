import { useRemoveRecordFilter } from '@/object-record/record-filter/hooks/useRemoveRecordFilter';
import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { type DashboardFilterKind } from '@/page-layout/dashboard-filters/types/DashboardFilterKind';
import { useSetDashboardFilterBinding } from '@/side-panel/pages/page-layout/hooks/useSetDashboardFilterBinding';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

export const useConnectDashboardFilter = () => {
  const { closeDropdown } = useCloseDropdown();
  const { removeRecordFilter } = useRemoveRecordFilter();
  const { setDashboardFilterBinding } = useSetDashboardFilterBinding();

  const connectDashboardFilter = ({
    dropdownId,
    filterId,
    label,
    icon,
    defaultValue,
    filterKind,
    bindingField,
    selectedFilterId,
    recordFilterId,
  }: {
    dropdownId: string;
    filterId: string;
    label: string;
    icon?: string;
    defaultValue?: PageLayoutFilterDefaultValue;
    filterKind: DashboardFilterKind;
    bindingField: DashboardFilterBindingField;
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
        bindingField: null,
      });
    }

    const isConnected = setDashboardFilterBinding({
      filterId,
      bindingField,
      newFilter: { label, icon, defaultValue, ...filterKind },
    });

    if (!isConnected || !isDefined(recordFilterId)) {
      return;
    }

    removeRecordFilter({ recordFilterId });
  };

  return { connectDashboardFilter };
};
