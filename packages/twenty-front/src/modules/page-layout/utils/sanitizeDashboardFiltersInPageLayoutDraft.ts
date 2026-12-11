import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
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

  const objectMetadataIdByActiveWidgetId = new Map(
    pageLayoutDraft.tabs
      .filter(({ isActive }) => isActive)
      .flatMap(({ widgets }) => widgets.filter(({ isActive }) => isActive))
      .map(({ id, objectMetadataId }) => [id, objectMetadataId]),
  );

  const isBindingTargetAvailable = ({
    pageLayoutWidgetId,
    fieldMetadataId,
  }: Pick<
    PageLayoutFilterBinding,
    'pageLayoutWidgetId' | 'fieldMetadataId'
  >) => {
    const objectMetadataId =
      objectMetadataIdByActiveWidgetId.get(pageLayoutWidgetId);

    return (
      isDefined(objectMetadataId) &&
      (fieldMetadataItemsByObjectMetadataId.get(objectMetadataId) ?? []).some(
        ({ id, isActive }) => id === fieldMetadataId && isActive,
      )
    );
  };

  return {
    ...pageLayoutDraft,
    filters: pageLayoutDraft.filters.flatMap((filter) => {
      const persistedFilter = persistedFilters.find(
        ({ id }) => id === filter.id,
      );

      const bindings = filter.bindings.flatMap((binding) => {
        if (!objectMetadataIdByActiveWidgetId.has(binding.pageLayoutWidgetId)) {
          return [];
        }

        if (isBindingTargetAvailable(binding)) {
          return [binding];
        }

        const persistedBinding = persistedFilter?.bindings.find(
          ({ pageLayoutWidgetId }) =>
            pageLayoutWidgetId === binding.pageLayoutWidgetId,
        );

        return isDefined(persistedBinding) ? [persistedBinding] : [];
      });

      if (!isDefined(persistedFilter) && !isNonEmptyArray(bindings)) {
        return [];
      }

      return [{ ...filter, bindings }];
    }),
  };
};
