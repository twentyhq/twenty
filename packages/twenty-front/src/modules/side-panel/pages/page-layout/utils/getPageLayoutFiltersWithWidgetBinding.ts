import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
} from '~/generated-metadata/graphql';

const getBindingsWithWidgetBinding = ({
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

  const hasWidgetBinding = bindings.some(
    ({ pageLayoutWidgetId }) => pageLayoutWidgetId === widgetId,
  );

  if (!hasWidgetBinding) {
    return [
      ...bindings,
      { id: v4(), pageLayoutWidgetId: widgetId, fieldMetadataId },
    ];
  }

  return bindings.map((binding) =>
    binding.pageLayoutWidgetId === widgetId
      ? { ...binding, fieldMetadataId }
      : binding,
  );
};

export const getPageLayoutFiltersWithWidgetBinding = ({
  filters,
  savedFilterIds,
  filterId,
  widgetId,
  fieldMetadataId,
  newFilter,
}: {
  filters: PageLayoutFilter[];
  savedFilterIds: string[];
  filterId: string;
  widgetId: string;
  fieldMetadataId: string | null;
  newFilter?: Pick<
    PageLayoutFilter,
    'label' | 'type' | 'targetObjectMetadataId'
  >;
}): PageLayoutFilter[] => {
  const filter = filters.find(({ id }) => id === filterId);

  if (!isDefined(filter)) {
    if (!isDefined(newFilter) || !isDefined(fieldMetadataId)) {
      return filters;
    }

    return [
      ...filters,
      {
        id: filterId,
        type: newFilter.type,
        label: newFilter.label,
        fieldMetadataId:
          newFilter.type === PageLayoutFilterType.SELECT
            ? fieldMetadataId
            : null,
        targetObjectMetadataId: newFilter.targetObjectMetadataId ?? null,
        position: Math.max(-1, ...filters.map(({ position }) => position)) + 1,
        bindings: [{ id: v4(), pageLayoutWidgetId: widgetId, fieldMetadataId }],
      },
    ];
  }

  const bindings = getBindingsWithWidgetBinding({
    bindings: filter.bindings,
    widgetId,
    fieldMetadataId,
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
