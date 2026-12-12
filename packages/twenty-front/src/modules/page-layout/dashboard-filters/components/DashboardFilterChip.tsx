import { fieldMetadataItemByIdSelector } from '@/object-metadata/states/fieldMetadataItemByIdSelector';
import { DATE_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/object-record/object-filter-dropdown/constants/DatePickerDropdownContentWidth';
import { DashboardDateFilterDropdownContent } from '@/page-layout/dashboard-filters/components/DashboardDateFilterDropdownContent';
import { DASHBOARD_FILTER_TYPE_ICONS } from '@/page-layout/dashboard-filters/constants/DashboardFilterTypeIcons';
import { DashboardSelectFilterDropdownContent } from '@/page-layout/dashboard-filters/components/DashboardSelectFilterDropdownContent';
import { useOpenDashboardFilterSettings } from '@/page-layout/dashboard-filters/hooks/useOpenDashboardFilterSettings';
import { convertDashboardDateFilterToRecordFilter } from '@/page-layout/dashboard-filters/utils/convertDashboardDateFilterToRecordFilter';
import { convertDashboardSelectFilterToRecordFilterOrThrow } from '@/page-layout/dashboard-filters/utils/convertDashboardSelectFilterToRecordFilterOrThrow';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { SIDE_PANEL_CLICK_OUTSIDE_ID } from '@/side-panel/constants/SidePanelClickOutsideId';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { SortOrFilterChip } from '@/views/components/SortOrFilterChip';
import { useGetRecordFilterChipLabelValue } from '@/views/hooks/useGetRecordFilterChipLabelValue';
import { isDefined } from 'twenty-shared/utils';
import {
  Dropdown,
  type DropdownDismissEvent,
} from 'twenty-ui/components/navigation';
import { useIcons } from 'twenty-ui/icon/provider';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
} from '~/generated-metadata/graphql';

type DashboardFilterChipProps = {
  filter: Pick<
    PageLayoutFilter,
    | 'id'
    | 'type'
    | 'label'
    | 'icon'
    | 'fieldMetadataId'
    | 'bindings'
    | 'defaultValue'
  >;
};

export const DashboardFilterChip = ({ filter }: DashboardFilterChipProps) => {
  const { getIcon } = useIcons();
  const { getRecordFilterChipLabelValue } = useGetRecordFilterChipLabelValue();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const { openDashboardFilterSettings } = useOpenDashboardFilterSettings();

  const { foundFieldMetadataItem: selectSourceFieldMetadataItem } =
    useAtomFamilySelectorValue(fieldMetadataItemByIdSelector, {
      fieldMetadataItemId: filter.fieldMetadataId ?? '',
    });

  const isSelectFilter = filter.type === PageLayoutFilterType.SELECT;

  const getRecordFilter = () => {
    if (!isSelectFilter) {
      return convertDashboardDateFilterToRecordFilter(filter);
    }

    // A cached layout can outlive its source field; the label lookup would throw.
    if (!isDefined(selectSourceFieldMetadataItem)) {
      return undefined;
    }

    return convertDashboardSelectFilterToRecordFilterOrThrow(filter);
  };

  const recordFilter = getRecordFilter();
  const FilterIcon = isDefined(filter.icon)
    ? getIcon(filter.icon)
    : DASHBOARD_FILTER_TYPE_ICONS[filter.type];

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen && isPageLayoutInEditMode) {
      openDashboardFilterSettings({
        filterId: filter.id,
        label: filter.label,
        Icon: FilterIcon,
      });
    }
  };

  const handleInteractOutside = (event: DropdownDismissEvent) => {
    const isInSidePanel = isDefined(
      event.target?.closest(
        `[data-click-outside-id="${SIDE_PANEL_CLICK_OUTSIDE_ID}"]`,
      ),
    );

    if (isPageLayoutInEditMode && isInSidePanel) {
      event.preventDefault();
    }
  };

  return (
    <DropdownRoot
      dropdownId={`dashboard-filter-${filter.id}`}
      type={isSelectFilter ? 'picker' : 'panel'}
      onOpenChange={handleOpenChange}
      onInteractOutside={handleInteractOutside}
    >
      <Dropdown.Trigger render={<div />} nativeButton={false}>
        <SortOrFilterChip
          type="filter"
          labelKey={filter.label}
          labelValue={
            isDefined(recordFilter)
              ? getRecordFilterChipLabelValue({ recordFilter })
              : ''
          }
          Icon={FilterIcon}
        />
      </Dropdown.Trigger>
      <DropdownContent
        align="start"
        sideOffset={8}
        width={
          isSelectFilter
            ? GenericDropdownContentWidth.Large
            : DATE_PICKER_DROPDOWN_CONTENT_WIDTH
        }
        aria-label={filter.label}
      >
        {isSelectFilter ? (
          <DashboardSelectFilterDropdownContent selectFilter={filter} />
        ) : (
          <DashboardDateFilterDropdownContent dateFilter={filter} />
        )}
      </DropdownContent>
    </DropdownRoot>
  );
};
