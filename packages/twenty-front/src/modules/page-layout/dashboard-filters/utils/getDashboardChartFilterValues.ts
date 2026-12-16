import { type DashboardChartFilterValue } from '@/page-layout/dashboard-filters/types/DashboardChartFilterValue';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const getDashboardChartFilterValues = ({
  filters,
  widgetId,
}: {
  filters: Pick<PageLayoutFilter, 'id' | 'bindings' | 'defaultValue'>[];
  widgetId: string;
}): DashboardChartFilterValue[] =>
  filters.flatMap(({ id, bindings, defaultValue }) => {
    const binding = bindings.find(
      ({ pageLayoutWidgetId }) => pageLayoutWidgetId === widgetId,
    );

    if (!isDefined(binding) || !isDefined(defaultValue)) {
      return [];
    }

    return [
      {
        pageLayoutFilterId: id,
        fieldMetadataId: binding.fieldMetadataId,
        operand: defaultValue.operand,
        value: defaultValue.value,
      },
    ];
  });
