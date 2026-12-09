import { DATE_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/object-record/object-filter-dropdown/constants/DatePickerDropdownContentWidth';
import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { useTimeZoneAbbreviationForNowInUserTimeZone } from '@/object-record/record-filter/hooks/useTimeZoneAbbreviationForNowInUserTimeZone';
import { DASHBOARD_DATE_FILTER_OPERANDS } from '@/page-layout/dashboard-filters/constants/DashboardDateFilterOperands';
import { useDashboardFilterOverridesState } from '@/page-layout/dashboard-filters/hooks/useDashboardFilterOverridesState';
import { getDashboardDateFilterValueForOperand } from '@/page-layout/dashboard-filters/utils/getDashboardDateFilterValueForOperand';
import { getDashboardFilterOverridesWithValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesWithValue';
import { useCurrentPageLayoutOrThrow } from '@/page-layout/hooks/useCurrentPageLayoutOrThrow';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { DropdownMenuInnerSelect } from '@/ui/layout/dropdown/components/DropdownMenuInnerSelect';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { type SelectOption } from 'twenty-ui/primitives/input';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardDateFilterOperandSelectProps = {
  dateFilter: Pick<PageLayoutFilter, 'id' | 'defaultValue'>;
};

export const DashboardDateFilterOperandSelect = ({
  dateFilter,
}: DashboardDateFilterOperandSelectProps) => {
  const { t } = useLingui();
  const { userTimezone, isSystemTimezone } = useUserTimezone();
  const { userTimeZoneAbbreviation } =
    useTimeZoneAbbreviationForNowInUserTimeZone();
  const { currentPageLayout } = useCurrentPageLayoutOrThrow();
  const [, setDashboardFilterOverrides] = useDashboardFilterOverridesState();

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
    options.find(({ value }) => value === dateFilter.defaultValue?.operand) ??
    options[0];

  const handleOperandChange = ({ value }: SelectOption) => {
    const operand = DASHBOARD_DATE_FILTER_OPERANDS.find(
      (dateOperand) => dateOperand === value,
    );

    if (!isDefined(operand)) {
      return;
    }

    setDashboardFilterOverrides((overrides) =>
      getDashboardFilterOverridesWithValue({
        overrides,
        filterId: dateFilter.id,
        value: getDashboardDateFilterValueForOperand({
          operand,
          previousValue: dateFilter.defaultValue,
          timeZone: userTimezone,
        }),
        savedValue: currentPageLayout.filters?.find(
          ({ id }) => id === dateFilter.id,
        )?.defaultValue,
      }),
    );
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
