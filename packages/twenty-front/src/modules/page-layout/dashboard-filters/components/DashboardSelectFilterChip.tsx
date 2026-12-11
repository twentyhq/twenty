import { fieldMetadataItemByIdSelector } from '@/object-metadata/states/fieldMetadataItemByIdSelector';
import { DashboardFilterChipDropdown } from '@/page-layout/dashboard-filters/components/DashboardFilterChipDropdown';
import { DashboardSelectFilterDropdownContent } from '@/page-layout/dashboard-filters/components/DashboardSelectFilterDropdownContent';
import { convertDashboardSelectFilterToRecordFilterOrThrow } from '@/page-layout/dashboard-filters/utils/convertDashboardSelectFilterToRecordFilterOrThrow';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useGetRecordFilterChipLabelValue } from '@/views/hooks/useGetRecordFilterChipLabelValue';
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
  const { getRecordFilterChipLabelValue } = useGetRecordFilterChipLabelValue();
  const { foundFieldMetadataItem: sourceFieldMetadataItem } =
    useAtomFamilySelectorValue(fieldMetadataItemByIdSelector, {
      fieldMetadataItemId: selectFilter.fieldMetadataId ?? '',
    });

  // A cached layout can outlive its source field; the label lookup would throw.
  const recordFilter = isDefined(sourceFieldMetadataItem)
    ? convertDashboardSelectFilterToRecordFilterOrThrow(selectFilter)
    : undefined;

  return (
    <DashboardFilterChipDropdown
      filter={selectFilter}
      labelValue={
        isDefined(recordFilter)
          ? getRecordFilterChipLabelValue({ recordFilter })
          : ''
      }
      dropdownType="picker"
      contentWidth={GenericDropdownContentWidth.Large}
    >
      <DashboardSelectFilterDropdownContent selectFilter={selectFilter} />
    </DashboardFilterChipDropdown>
  );
};
