import { fieldMetadataItemByIdSelector } from '@/object-metadata/states/fieldMetadataItemByIdSelector';
import { DashboardFilterChipDropdown } from '@/page-layout/dashboard-filters/components/DashboardFilterChipDropdown';
import { DashboardSelectFilterDropdownContent } from '@/page-layout/dashboard-filters/components/DashboardSelectFilterDropdownContent';
import { convertDashboardSelectFilterToRecordFilterOrThrow } from '@/page-layout/dashboard-filters/utils/convertDashboardSelectFilterToRecordFilterOrThrow';
import { type DashboardFilterChipPlacement } from '@/page-layout/dashboard-filters/types/DashboardFilterChipPlacement';
import { getDashboardFilterValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useGetRecordFilterValueLabel } from '@/object-record/record-filter/hooks/useGetRecordFilterValueLabel';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardSelectFilterChipProps = {
  placement: DashboardFilterChipPlacement;
  selectFilter: Pick<
    PageLayoutFilter,
    'id' | 'type' | 'label' | 'icon' | 'fieldMetadataId' | 'defaultValue'
  >;
};

export const DashboardSelectFilterChip = ({
  placement,
  selectFilter,
}: DashboardSelectFilterChipProps) => {
  const { getRecordFilterValueLabel } = useGetRecordFilterValueLabel();
  const { foundFieldMetadataItem: sourceFieldMetadataItem } =
    useAtomFamilySelectorValue(fieldMetadataItemByIdSelector, {
      fieldMetadataItemId: selectFilter.fieldMetadataId ?? '',
    });

  const isSourceFieldInMetadata = isDefined(sourceFieldMetadataItem);
  const recordFilter = isSourceFieldInMetadata
    ? convertDashboardSelectFilterToRecordFilterOrThrow(selectFilter)
    : undefined;

  const filterValue = getDashboardFilterValue(selectFilter);
  const valueLabel = isDefined(recordFilter)
    ? getRecordFilterValueLabel(recordFilter)
    : undefined;

  return (
    <DashboardFilterChipDropdown
      placement={placement}
      filter={selectFilter}
      filterValue={filterValue}
      valueLabel={valueLabel}
    >
      <DashboardSelectFilterDropdownContent
        selectFilter={selectFilter}
        filterValue={filterValue}
      />
    </DashboardFilterChipDropdown>
  );
};
