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

  const isActiveField = (
    fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'isActive'>[],
    fieldMetadataId: string,
  ) =>
    fieldMetadataItems.some(
      ({ id, isActive }) => id === fieldMetadataId && isActive,
    );

  const isBindingTargetAvailable = ({
    pageLayoutWidgetId,
    fieldMetadataId,
    relationTargetFieldMetadataId,
  }: Pick<
    PageLayoutFilterBinding,
    'pageLayoutWidgetId' | 'fieldMetadataId' | 'relationTargetFieldMetadataId'
  >) => {
    const objectMetadataId =
      objectMetadataIdByActiveWidgetId.get(pageLayoutWidgetId);

    return (
      isDefined(objectMetadataId) &&
      isActiveField(
        fieldMetadataItemsByObjectMetadataId.get(objectMetadataId) ?? [],
        fieldMetadataId,
      ) &&
      (!isDefined(relationTargetFieldMetadataId) ||
        isActiveField(
          [...fieldMetadataItemsByObjectMetadataId.values()].flat(),
          relationTargetFieldMetadataId,
        ))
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
