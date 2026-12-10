import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isDashboardDateFilterChart } from '@/page-layout/dashboard-filters/utils/isDashboardDateFilterChart';
import { type DraftPageLayout } from '@/page-layout/types/DraftPageLayout';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import {
  type PageLayoutFilter,
  type PageLayoutFilterBinding,
} from '~/generated-metadata/graphql';

export const sanitizeDashboardFiltersInPageLayoutDraft = ({
  pageLayoutDraft,
  persistedFilters,
  fieldMetadataItemsByObjectMetadataId,
}: {
  pageLayoutDraft: DraftPageLayout;
  persistedFilters: Pick<PageLayoutFilter, 'id' | 'bindings'>[];
  fieldMetadataItemsByObjectMetadataId: Map<
    string,
    Pick<FieldMetadataItem, 'id' | 'isActive'>[]
  >;
}): DraftPageLayout => {
  if (!isDefined(pageLayoutDraft.filters)) {
    return pageLayoutDraft;
  }

  const activeWidgetsById = new Map(
    pageLayoutDraft.tabs
      .filter(({ isActive }) => isActive)
      .flatMap(({ widgets }) => widgets.filter(({ isActive }) => isActive))
      .map((widget) => [widget.id, widget]),
  );

  const isBindingTargetAvailable = ({
    binding: { pageLayoutWidgetId, fieldMetadataId },
    hasPersistedBinding,
  }: {
    binding: Pick<
      PageLayoutFilterBinding,
      'pageLayoutWidgetId' | 'fieldMetadataId'
    >;
    hasPersistedBinding: boolean;
  }) => {
    const widget = activeWidgetsById.get(pageLayoutWidgetId);

    return (
      isDefined(widget) &&
      isDefined(widget.objectMetadataId) &&
      (hasPersistedBinding ||
        isDashboardDateFilterChart(widget.configuration.configurationType)) &&
      (
        fieldMetadataItemsByObjectMetadataId.get(widget.objectMetadataId) ?? []
      ).some(({ id, isActive }) => id === fieldMetadataId && isActive)
    );
  };

  return {
    ...pageLayoutDraft,
    filters: pageLayoutDraft.filters.flatMap((filter) => {
      const persistedFilter = persistedFilters.find(
        ({ id }) => id === filter.id,
      );

      const bindings = filter.bindings.flatMap((binding) => {
        if (!activeWidgetsById.has(binding.pageLayoutWidgetId)) {
          return [];
        }

        const persistedBinding = persistedFilter?.bindings.find(
          ({ pageLayoutWidgetId }) =>
            pageLayoutWidgetId === binding.pageLayoutWidgetId,
        );

        if (
          isBindingTargetAvailable({
            binding,
            hasPersistedBinding: isDefined(persistedBinding),
          })
        ) {
          return [binding];
        }

        return isDefined(persistedBinding) ? [persistedBinding] : [];
      });

      if (!isDefined(persistedFilter) && !isNonEmptyArray(bindings)) {
        return [];
      }

      return [{ ...filter, bindings }];
    }),
  };
};
