import { DATE_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/object-record/object-filter-dropdown/constants/DatePickerDropdownContentWidth';
import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { useTimeZoneAbbreviationForNowInUserTimeZone } from '@/object-record/record-filter/hooks/useTimeZoneAbbreviationForNowInUserTimeZone';
import { DASHBOARD_DATE_FILTER_OPERANDS } from '@/page-layout/dashboard-filters/constants/DashboardDateFilterOperands';
import { useSetDashboardDateFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardDateFilterValue';
import { getDashboardDateFilterValueForOperand } from '@/page-layout/dashboard-filters/utils/getDashboardDateFilterValueForOperand';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { DropdownMenuInnerSelect } from '@/ui/layout/dropdown/components/DropdownMenuInnerSelect';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { type SelectOption } from 'twenty-ui/primitives/input';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
} from '~/generated-metadata/graphql';

type DashboardDateFilterOperandSelectProps = {
  dateFilter: Pick<PageLayoutFilter, 'id'>;
  filterValue: PageLayoutFilterDefaultValue;
};

export const DashboardDateFilterOperandSelect = ({
  dateFilter,
  filterValue,
}: DashboardDateFilterOperandSelectProps) => {
  const { t } = useLingui();
  const { userTimezone, isSystemTimezone } = useUserTimezone();
  const { userTimeZoneAbbreviation } =
    useTimeZoneAbbreviationForNowInUserTimeZone();
  const { setDashboardDateFilterValue } = useSetDashboardDateFilterValue();

  const options: SelectOption[] = DASHBOARD_DATE_FILTER_OPERANDS.map(
    (dateOperand) => ({
      label: getOperandLabel(
        dateOperand,
        isSystemTimezone ? null : userTimeZoneAbbreviation,
      ),
      value: dateOperand,
    }),
  );

  const selectedOption =
    options.find(({ value }) => value === filterValue.operand) ?? options[0];

  const handleOperandChange = ({ value }: SelectOption) => {
    const newOperand = DASHBOARD_DATE_FILTER_OPERANDS.find(
      (dateOperand) => dateOperand === value,
    );

    if (!isDefined(newOperand)) {
      return;
    }

    setDashboardDateFilterValue({
      filterId: dateFilter.id,
      value: getDashboardDateFilterValueForOperand({
        operand: newOperand,
        value: filterValue.value,
        timeZone: userTimezone,
      }),
    });
  };

  return (
    <DropdownMenuInnerSelect
      dropdownId={`dashboard-date-filter-${dateFilter.id}-operand`}
      aria-label={t`Operand`}
      selectedOption={selectedOption}
      onChange={handleOperandChange}
      options={options}
      widthInPixels={DATE_PICKER_DROPDOWN_CONTENT_WIDTH}
    />
  );
};
