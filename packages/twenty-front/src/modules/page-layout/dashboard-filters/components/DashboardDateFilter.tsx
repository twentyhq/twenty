import { useGetDateFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateFilterDisplayValue';
import { useGetDateRangeFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateRangeFilterDisplayValue';
import { getOperandLabelShort } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { DashboardDateFilterDropdown } from '@/page-layout/dashboard-filters/components/DashboardDateFilterDropdown';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { Dropdown } from '@/ui/layout/dropdown/components/Dropdown';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { SortOrFilterChip } from '@/views/components/SortOrFilterChip';
import { styled } from '@linaria/react';
import { isDefined, plainDateFilterValueSchema } from 'twenty-shared/utils';
import { IconCalendarEvent } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { themeCssVariables } from 'twenty-ui/theme';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

const StyledTrigger = styled.button`
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.smRound};
  padding: 0;

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
  }
`;

type DashboardDateFilterProps = {
  filter: PageLayoutFilter;
  value: PageLayoutFilterDefaultValue | null;
  onChange: (value: PageLayoutFilterDefaultValue | null) => void;
};

export const DashboardDateFilter = ({
  filter,
  value,
  onChange,
}: DashboardDateFilterProps) => {
  const { getIcon } = useIcons();
  const { userTimezone } = useUserTimezone();
  const { getDateFilterDisplayValue } = useGetDateFilterDisplayValue();
  const { getDateRangeFilterDisplayValue } =
    useGetDateRangeFilterDisplayValue();
  const dropdownId = `dashboard-date-filter-${filter.id}`;
  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    dropdownId,
  );
  const plainDate = plainDateFilterValueSchema.safeParse(value?.value).data;
  let displayValue = '';

  if (value?.operand === ViewFilterOperand.IS_BETWEEN) {
    displayValue = getDateRangeFilterDisplayValue(value.value);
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
      dropdownPlacement="bottom-start"
      dropdownOffset={{ y: 8 }}
      clickableComponentRole="presentation"
      clickableComponent={
        <StyledTrigger
          type="button"
          aria-expanded={isDropdownOpen}
          aria-haspopup="dialog"
        >
          <SortOrFilterChip
            type="filter"
            labelKey={filter.label}
            labelValue={labelValue}
            Icon={
              isDefined(filter.icon) ? getIcon(filter.icon) : IconCalendarEvent
            }
          />
        </StyledTrigger>
      }
      dropdownComponents={
        <DashboardDateFilterDropdown
          dropdownId={dropdownId}
          label={filter.label}
          value={value}
          onChange={onChange}
        />
      }
    />
  );
};
