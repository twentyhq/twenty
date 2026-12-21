import { type DashboardWidgetFilterValue } from '@/page-layout/dashboard-filters/types/DashboardWidgetFilterValue';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const getDashboardWidgetFilterValues = ({
  filters,
  widgetId,
}: {
  filters: Pick<PageLayoutFilter, 'id' | 'bindings' | 'defaultValue'>[];
  widgetId: string;
}): DashboardWidgetFilterValue[] =>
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
        relationTargetFieldMetadataId: binding.relationTargetFieldMetadataId,
        subFieldName: binding.subFieldName,
        operand: defaultValue.operand,
        value: defaultValue.value,
      },
    ];
  });
