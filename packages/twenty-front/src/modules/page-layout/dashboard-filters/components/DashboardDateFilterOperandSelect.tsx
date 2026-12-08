import { DATE_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/object-record/object-filter-dropdown/constants/DatePickerDropdownContentWidth';
import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { useTimeZoneAbbreviationForNowInUserTimeZone } from '@/object-record/record-filter/hooks/useTimeZoneAbbreviationForNowInUserTimeZone';
import { DASHBOARD_DATE_FILTER_OPERANDS } from '@/page-layout/dashboard-filters/constants/DashboardDateFilterOperands';
import { useDashboardDateFilter } from '@/page-layout/dashboard-filters/hooks/useDashboardDateFilter';
import { useDashboardDateFilterSelectedOperand } from '@/page-layout/dashboard-filters/hooks/useDashboardDateFilterSelectedOperand';
import { useSetDashboardDateFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardDateFilterValue';
import { dashboardDateFilterPendingOperandComponentFamilyState } from '@/page-layout/dashboard-filters/states/dashboardDateFilterPendingOperandComponentFamilyState';
import { getDashboardDateFilterValueForOperand } from '@/page-layout/dashboard-filters/utils/getDashboardDateFilterValueForOperand';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { DropdownMenuInnerSelect } from '@/ui/layout/dropdown/components/DropdownMenuInnerSelect';
import { useSetAtomComponentFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentFamilyState';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { type SelectOption } from 'twenty-ui/primitives/input';

type DashboardDateFilterOperandSelectProps = {
  filterId: string;
  dropdownId: string;
};

export const DashboardDateFilterOperandSelect = ({
  filterId,
  dropdownId,
}: DashboardDateFilterOperandSelectProps) => {
  const { t } = useLingui();
  const dateFilter = useDashboardDateFilter(filterId);
  const selectedOperand = useDashboardDateFilterSelectedOperand(filterId);
  const setDashboardDateFilterPendingOperand = useSetAtomComponentFamilyState(
    dashboardDateFilterPendingOperandComponentFamilyState,
    filterId,
  );
  const { setDashboardDateFilterValue } = useSetDashboardDateFilterValue();
  const { userTimezone, isSystemTimezone } = useUserTimezone();
  const { userTimeZoneAbbreviation } =
    useTimeZoneAbbreviationForNowInUserTimeZone();

  const options: SelectOption[] = DASHBOARD_DATE_FILTER_OPERANDS.map(
    (operand) => ({
      label: getOperandLabel(
        operand,
        isSystemTimezone ? null : userTimeZoneAbbreviation,
      ),
      value: operand,
    }),
  );
  const selectedOption =
    options.find(({ value }) => value === selectedOperand) ?? options[0];

  const handleOperandChange = ({ value }: SelectOption) => {
    const operand = DASHBOARD_DATE_FILTER_OPERANDS.find(
      (dateOperand) => dateOperand === value,
    );

    if (!isDefined(operand)) {
      return;
    }

    const valueForOperand = getDashboardDateFilterValueForOperand({
      operand,
      value: dateFilter?.value ?? null,
      timeZone: userTimezone,
    });

    if (!isDefined(valueForOperand)) {
      setDashboardDateFilterPendingOperand(operand);
      return;
    }

    setDashboardDateFilterPendingOperand(undefined);
    setDashboardDateFilterValue({ filterId, value: valueForOperand });
  };

  return (
    <DropdownMenuInnerSelect
      dropdownId={dropdownId}
      aria-label={t`Operand`}
      selectedOption={selectedOption}
      onChange={handleOperandChange}
      options={options}
      widthInPixels={DATE_PICKER_DROPDOWN_CONTENT_WIDTH}
    />
  );
};
