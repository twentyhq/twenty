import { fieldMetadataItemByIdSelector } from '@/object-metadata/states/fieldMetadataItemByIdSelector';
import { DashboardFilterChipDropdown } from '@/page-layout/dashboard-filters/components/DashboardFilterChipDropdown';
import { DashboardSelectFilterDropdownContent } from '@/page-layout/dashboard-filters/components/DashboardSelectFilterDropdownContent';
import { convertDashboardSelectFilterToRecordFilterOrThrow } from '@/page-layout/dashboard-filters/utils/convertDashboardSelectFilterToRecordFilterOrThrow';
import { getDashboardFilterValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useGetRecordFilterChipLabels } from '@/views/hooks/useGetRecordFilterChipLabels';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardSelectFilterChipProps = {
  selectFilter: Pick<
    PageLayoutFilter,
    'id' | 'type' | 'label' | 'icon' | 'fieldMetadataId' | 'defaultValue'
  >;
};

export const DashboardSelectFilterChip = ({
  selectFilter,
}: DashboardSelectFilterChipProps) => {
  const { getRecordFilterChipLabels } = useGetRecordFilterChipLabels();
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
    ? getRecordFilterChipLabels({ recordFilter }).valueLabel
    : undefined;

  return (
    <DashboardFilterChipDropdown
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
