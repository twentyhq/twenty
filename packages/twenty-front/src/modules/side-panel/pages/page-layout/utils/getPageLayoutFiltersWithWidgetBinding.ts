import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { type NewDashboardFilter } from '@/side-panel/pages/page-layout/types/NewDashboardFilter';
import { buildNewDashboardFilter } from '@/side-panel/pages/page-layout/utils/buildNewDashboardFilter';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

const getBindingsWithWidgetBinding = ({
  bindings,
  widgetId,
  bindingField,
}: {
  bindings: PageLayoutFilter['bindings'];
  widgetId: string;
  bindingField: DashboardFilterBindingField | null;
}): PageLayoutFilter['bindings'] => {
  if (!isDefined(bindingField)) {
    return bindings.filter(
      ({ pageLayoutWidgetId }) => pageLayoutWidgetId !== widgetId,
    );
  }

  const hasWidgetBinding = bindings.some(
    ({ pageLayoutWidgetId }) => pageLayoutWidgetId === widgetId,
  );

  if (!hasWidgetBinding) {
    return [
      ...bindings,
      { id: v4(), pageLayoutWidgetId: widgetId, ...bindingField },
    ];
  }

  return bindings.map((binding) =>
    binding.pageLayoutWidgetId === widgetId
      ? { ...binding, ...bindingField }
      : binding,
  );
};

export const getPageLayoutFiltersWithWidgetBinding = ({
  filters,
  savedFilterIds,
  filterId,
  widgetId,
  bindingField,
  newFilter,
}: {
  filters: PageLayoutFilter[];
  savedFilterIds: string[];
  filterId: string;
  widgetId: string;
  bindingField: DashboardFilterBindingField | null;
  newFilter?: NewDashboardFilter;
}): PageLayoutFilter[] => {
  const filter = filters.find(({ id }) => id === filterId);

  if (!isDefined(filter)) {
    if (!isDefined(newFilter) || !isDefined(bindingField)) {
      return filters;
    }

    return [
      ...filters,
      buildNewDashboardFilter({
        filterId,
        widgetId,
        bindingField,
        newFilter,
        position: Math.max(-1, ...filters.map(({ position }) => position)) + 1,
      }),
    ];
  }

  const bindings = getBindingsWithWidgetBinding({
    bindings: filter.bindings,
    widgetId,
    bindingField,
  });

  if (!isNonEmptyArray(bindings) && !savedFilterIds.includes(filterId)) {
    return filters.filter(({ id }) => id !== filterId);
  }

  return filters.map((currentFilter) =>
    currentFilter.id === filterId
      ? { ...currentFilter, bindings }
      : currentFilter,
  );
};
