import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

const getBindingsWithChartBinding = ({
  bindings,
  widgetId,
  fieldMetadataId,
}: {
  bindings: PageLayoutFilter['bindings'];
  widgetId: string;
  fieldMetadataId: string | null;
}): PageLayoutFilter['bindings'] => {
  if (!isDefined(fieldMetadataId)) {
    return bindings.filter(
      ({ pageLayoutWidgetId }) => pageLayoutWidgetId !== widgetId,
    );
  }

  return bindings.map((binding) =>
    binding.pageLayoutWidgetId === widgetId
      ? { ...binding, fieldMetadataId }
      : binding,
  );
};

export const getPageLayoutFiltersWithChartBinding = ({
  filters,
  filterId,
  widgetId,
  fieldMetadataId,
}: {
  filters: PageLayoutFilter[];
  filterId: string;
  widgetId: string;
  fieldMetadataId: string | null;
}): PageLayoutFilter[] =>
  filters.map((filter) =>
    filter.id === filterId
      ? {
          ...filter,
          bindings: getBindingsWithChartBinding({
            bindings: filter.bindings,
            widgetId,
            fieldMetadataId,
          }),
        }
      : filter,
  );
