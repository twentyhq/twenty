import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
} from '~/generated-metadata/graphql';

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
  newFilter?: Pick<
    PageLayoutFilter,
    'label' | 'icon' | 'type' | 'targetObjectMetadataId'
  >;
}): PageLayoutFilter[] => {
  const filter = filters.find(({ id }) => id === filterId);

  if (!isDefined(filter)) {
    if (!isDefined(newFilter) || !isDefined(bindingField)) {
      return filters;
    }

    return [
      ...filters,
      {
        id: filterId,
        type: newFilter.type,
        label: newFilter.label,
        icon: newFilter.icon ?? null,
        fieldMetadataId:
          newFilter.type === PageLayoutFilterType.SELECT
            ? (bindingField.relationTargetFieldMetadataId ??
              bindingField.fieldMetadataId)
            : null,
        targetObjectMetadataId: newFilter.targetObjectMetadataId ?? null,
        position: Math.max(-1, ...filters.map(({ position }) => position)) + 1,
        bindings: [{ id: v4(), pageLayoutWidgetId: widgetId, ...bindingField }],
      },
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
