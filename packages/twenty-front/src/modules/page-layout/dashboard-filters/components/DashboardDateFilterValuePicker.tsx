import { useGetRelativeDateFilterWithUserTimezone } from '@/object-record/record-filter/hooks/useGetRelativeDateFilterWithUserTimezone';
import { stringifyRelativeDateFilter } from '@/object-record/record-filter/utils/stringifyRelativeDateFilter';
import { fieldMetadataItemByIdMapSelector } from '@/object-metadata/states/fieldMetadataItemByIdMapSelector';
import { getDateRangeFilterValueFromDateFilterValue } from '@/object-record/object-filter-dropdown/utils/getDateRangeFilterValueFromDateFilterValue';
import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { shouldDashboardDateFilterUseTime } from '@/page-layout/dashboard-filters/utils/shouldDashboardDateFilterUseTime';
import { DatePicker } from '@/ui/input/components/internal/date/components/DatePicker';
import { DateRangePicker } from '@/ui/input/components/internal/date/components/DateRangePicker';
import { DateTimePicker } from '@/ui/input/components/internal/date/components/DateTimePicker';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import {
  instantFilterValueSchema,
  isDefined,
  plainDateFilterValueSchema,
  resolveDateFilter,
  stringifyDateRangeFilterValue,
} from 'twenty-shared/utils';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

type DashboardDateFilterValuePickerProps = {
  dateFilter: Pick<PageLayoutFilter, 'id' | 'bindings'>;
  filterValue: PageLayoutFilterDefaultValue;
};

export const DashboardDateFilterValuePicker = ({
  dateFilter,
  filterValue,
}: DashboardDateFilterValuePickerProps) => {
  const { userTimezone } = useUserTimezone();
  const fieldMetadataItemByIdMap = useAtomStateValue(
    fieldMetadataItemByIdMapSelector,
  );
  const { setDashboardFilterValue } = useSetDashboardFilterValue();
  const { getRelativeDateFilterWithUserTimezone } =
    useGetRelativeDateFilterWithUserTimezone();

  const { operand, value } = filterValue;
  const instanceId = `dashboard-date-filter-${dateFilter.id}-value`;

  const handleValueChange = (newValue: string) => {
    setDashboardFilterValue({
      filterId: dateFilter.id,
      value: { operand, value: newValue },
    });
  };

  if (operand === ViewFilterOperand.IS_RELATIVE) {
    const relativeDate = resolveDateFilter({ operand, value });

    return (
      <DatePicker
        instanceId={instanceId}
        isRelative
        relativeDate={relativeDate ?? undefined}
        plainDateString={null}
        onRelativeDateChange={(newRelativeDate) =>
          handleValueChange(
            isDefined(newRelativeDate)
              ? stringifyRelativeDateFilter(
                  getRelativeDateFilterWithUserTimezone(newRelativeDate),
                )
              : '',
          )
        }
        onClear={() => handleValueChange('')}
      />
    );
  }

  if (operand === ViewFilterOperand.IS_BETWEEN) {
    return (
      <DateRangePicker
        instanceId={instanceId}
        dateRange={getDateRangeFilterValueFromDateFilterValue({
          value,
          timeZone: userTimezone,
        })}
        onChange={(dateRange) =>
          handleValueChange(stringifyDateRangeFilterValue(dateRange))
        }
      />
    );
  }

  const instant = instantFilterValueSchema.safeParse(value).data;
  const plainDate = plainDateFilterValueSchema.safeParse(value).data;

  if (
    shouldDashboardDateFilterUseTime({
      filterValue,
      bindings: dateFilter.bindings,
      fieldMetadataItemByIdMap,
    })
  ) {
    return (
      <DateTimePicker
        instanceId={instanceId}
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
      instanceId={instanceId}
      plainDateString={plainDate?.toString() ?? null}
      onChange={(plainDateString) => handleValueChange(plainDateString ?? '')}
      onClose={(plainDateString) => handleValueChange(plainDateString ?? '')}
      onClear={() => handleValueChange('')}
    />
  );
};
