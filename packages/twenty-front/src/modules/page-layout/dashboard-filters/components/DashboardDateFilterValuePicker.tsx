import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { getDateRangeFilterValueFromDateFilterValue } from '@/object-record/object-filter-dropdown/utils/getDateRangeFilterValueFromDateFilterValue';
import { useDashboardDateFilter } from '@/page-layout/dashboard-filters/hooks/useDashboardDateFilter';
import { useDashboardDateFilterSelectedOperand } from '@/page-layout/dashboard-filters/hooks/useDashboardDateFilterSelectedOperand';
import { useSetDashboardDateFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardDateFilterValue';
import { dashboardDateFilterPendingOperandComponentFamilyState } from '@/page-layout/dashboard-filters/states/dashboardDateFilterPendingOperandComponentFamilyState';
import { shouldDashboardDateFilterUseTime } from '@/page-layout/dashboard-filters/utils/shouldDashboardDateFilterUseTime';
import { DatePicker } from '@/ui/input/components/internal/date/components/DatePicker';
import { DateRangePicker } from '@/ui/input/components/internal/date/components/DateRangePicker';
import { DateTimePicker } from '@/ui/input/components/internal/date/components/DateTimePicker';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomComponentFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentFamilyState';
import { isNonEmptyString } from '@sniptt/guards';
import {
  instantFilterValueSchema,
  isDefined,
  plainDateFilterValueSchema,
  stringifyDateRangeFilterValue,
} from 'twenty-shared/utils';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

type DashboardDateFilterValuePickerProps = {
  filterId: string;
  dropdownId: string;
};

export const DashboardDateFilterValuePicker = ({
  filterId,
  dropdownId,
}: DashboardDateFilterValuePickerProps) => {
  const dateFilter = useDashboardDateFilter(filterId);
  const selectedOperand = useDashboardDateFilterSelectedOperand(filterId);
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);
  const setDashboardDateFilterPendingOperand = useSetAtomComponentFamilyState(
    dashboardDateFilterPendingOperandComponentFamilyState,
    filterId,
  );
  const { setDashboardDateFilterValue } = useSetDashboardDateFilterValue();
  const { userTimezone } = useUserTimezone();

  if (!isDefined(dateFilter)) {
    return null;
  }

  const handleValueChange = (value: string) => {
    if (!isNonEmptyString(value)) {
      setDashboardDateFilterPendingOperand(selectedOperand);
      setDashboardDateFilterValue({ filterId, value: null });
      return;
    }

    setDashboardDateFilterPendingOperand(undefined);
    setDashboardDateFilterValue({
      filterId,
      value: { operand: selectedOperand, value },
    });
  };

  if (selectedOperand === ViewFilterOperand.IS_BETWEEN) {
    return (
      <DateRangePicker
        instanceId={`${dropdownId}-date-range`}
        dateRange={getDateRangeFilterValueFromDateFilterValue({
          value: dateFilter.value?.value,
          timeZone: userTimezone,
        })}
        onChange={(dateRange) =>
          handleValueChange(stringifyDateRangeFilterValue(dateRange))
        }
      />
    );
  }

  const instant = instantFilterValueSchema.safeParse(
    dateFilter.value?.value,
  ).data;
  const plainDate = plainDateFilterValueSchema.safeParse(
    dateFilter.value?.value,
  ).data;

  if (
    shouldDashboardDateFilterUseTime({
      operand: selectedOperand,
      dateFilter,
      objectMetadataItems,
    })
  ) {
    return (
      <DateTimePicker
        instanceId={`${dropdownId}-date-time`}
        date={
          instant?.toZonedDateTimeISO(userTimezone) ??
          plainDate?.toZonedDateTime(userTimezone) ??
          null
        }
        onChange={(zonedDateTime) =>
          handleValueChange(zonedDateTime?.toInstant().toString() ?? '')
        }
        clearable={false}
      />
    );
  }

  return (
    <DatePicker
      instanceId={`${dropdownId}-date`}
      plainDateString={plainDate?.toString() ?? null}
      onChange={(plainDateString) => handleValueChange(plainDateString ?? '')}
      onClear={() => handleValueChange('')}
    />
  );
};
