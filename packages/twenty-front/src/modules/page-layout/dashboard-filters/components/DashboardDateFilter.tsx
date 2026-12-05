import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { useGetDateTimeFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateTimeFilterDisplayValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { FieldMetadataType } from 'twenty-shared/types';
import { useGetDateFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateFilterDisplayValue';
import { useGetDateRangeFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateRangeFilterDisplayValue';
import { getOperandLabelShort } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { DashboardDateFilterDropdown } from '@/page-layout/dashboard-filters/components/DashboardDateFilterDropdown';
import { SIDE_PANEL_CLICK_OUTSIDE_ID } from '@/side-panel/constants/SidePanelClickOutsideId';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { Dropdown } from '@/ui/layout/dropdown/components/Dropdown';
import { SortOrFilterChip } from '@/views/components/SortOrFilterChip';
import {
  instantFilterValueSchema,
  isDefined,
  plainDateFilterValueSchema,
} from 'twenty-shared/utils';
import { IconCalendarEvent } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

type DashboardDateFilterProps = {
  filter: Pick<PageLayoutFilter, 'id' | 'label' | 'icon'> & {
    bindings: Pick<PageLayoutFilter['bindings'][number], 'fieldMetadataId'>[];
  };
  onOpen?: () => void;
  value: PageLayoutFilterDefaultValue | null;
  onChange: (value: PageLayoutFilterDefaultValue | null) => void;
};

export const DashboardDateFilter = ({
  filter,
  onOpen,
  value,
  onChange,
}: DashboardDateFilterProps) => {
  const { getIcon } = useIcons();
  const { userTimezone } = useUserTimezone();
  const { getDateFilterDisplayValue } = useGetDateFilterDisplayValue();
  const { getDateTimeFilterDisplayValue } = useGetDateTimeFilterDisplayValue();
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);
  const boundFieldIds = new Set(
    filter.bindings.map(({ fieldMetadataId }) => fieldMetadataId),
  );
  const supportsDateTime = objectMetadataItems.some(({ fields }) =>
    fields.some(
      ({ id, type }) =>
        boundFieldIds.has(id) && type === FieldMetadataType.DATE_TIME,
    ),
  );
  const { getDateRangeFilterDisplayValue } =
    useGetDateRangeFilterDisplayValue();
  const dropdownId = `dashboard-date-filter-${filter.id}`;
  const plainDate = plainDateFilterValueSchema.safeParse(value?.value).data;
  const instant = instantFilterValueSchema.safeParse(value?.value).data;
  let displayValue = '';

  if (value?.operand === ViewFilterOperand.IS_BETWEEN) {
    displayValue = getDateRangeFilterDisplayValue(value.value);
  } else if (isDefined(instant)) {
    displayValue = getDateTimeFilterDisplayValue(
      instant.toZonedDateTimeISO(userTimezone),
    ).displayValue;
  } else if (isDefined(plainDate)) {
    displayValue = getDateFilterDisplayValue(
      plainDate.toZonedDateTime(userTimezone),
    ).displayValue;
  }

  const labelValue = isDefined(value)
    ? `${getOperandLabelShort(value.operand)}${displayValue}`
    : '';

  return (
    <Dropdown
      dropdownId={dropdownId}
      onOpen={onOpen}
      dropdownPlacement="bottom-start"
      dropdownOffset={{ y: 8 }}
      excludedClickOutsideIds={
        onOpen ? [SIDE_PANEL_CLICK_OUTSIDE_ID] : undefined
      }
      clickableComponent={
        <SortOrFilterChip
          type="filter"
          labelKey={filter.label}
          labelValue={labelValue}
          Icon={
            isDefined(filter.icon) ? getIcon(filter.icon) : IconCalendarEvent
          }
        />
      }
      dropdownComponents={
        <DashboardDateFilterDropdown
          dropdownId={dropdownId}
          label={filter.label}
          supportsDateTime={supportsDateTime}
          value={value}
          onChange={onChange}
        />
      }
    />
  );
};
