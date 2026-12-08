import { type DashboardChartFilterValue } from '@/page-layout/dashboard-filters/types/DashboardChartFilterValue';
import { type DashboardDateFilter } from '@/page-layout/dashboard-filters/types/DashboardDateFilter';
import { isDefined } from 'twenty-shared/utils';

export const getDashboardChartFilterValues = ({
  dateFilters,
  widgetId,
}: {
  dateFilters: Pick<DashboardDateFilter, 'id' | 'bindings' | 'value'>[];
  widgetId: string;
}): DashboardChartFilterValue[] =>
  dateFilters.flatMap(({ id, bindings, value }) => {
    const binding = bindings.find(
      ({ pageLayoutWidgetId }) => pageLayoutWidgetId === widgetId,
    );

    if (!isDefined(binding) || !isDefined(value)) {
      return [];
    }

    return [
      {
        pageLayoutFilterId: id,
        fieldMetadataId: binding.fieldMetadataId,
        operand: value.operand,
        value: value.value,
      },
    ];
  });
