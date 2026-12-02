import { type ViewFieldRelationScope } from 'twenty-shared/types';
import {
  getRecordTableWidgetLayout,
  isCurrentRecordViewFilter,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { sortByPositionInViewFilterGroup } from 'src/engine/metadata-modules/flat-view/utils/sort-by-position-in-view-filter-group.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { type WidgetView } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-details.type';
import { findFieldMetadataNameById } from 'src/engine/metadata-modules/flat-field-metadata/utils/find-field-metadata-name-by-id.util';

const buildColumnRelationScopeOutput = ({
  relationScope,
  toFieldName,
}: {
  relationScope: ViewFieldRelationScope;
  toFieldName: (fieldMetadataId: string | null | undefined) => string | null;
}) => ({
  filters: relationScope.filters.flatMap((filter) => {
    const fieldName = toFieldName(filter.fieldMetadataId);

    if (!isDefined(fieldName)) {
      return [];
    }

    return [
      {
        id: filter.id,
        fieldName,
        operand: filter.operand,
        value: filter.value,
        subFieldName: filter.subFieldName ?? null,
        relationTargetFieldName: toFieldName(
          filter.relationTargetFieldMetadataId,
        ),
        filterGroupId: filter.filterGroupId ?? null,
      },
    ];
  }),
  filterGroups: relationScope.filterGroups.map((filterGroup) => ({
    id: filterGroup.id,
    logicalOperator: filterGroup.logicalOperator,
    parentFilterGroupId: filterGroup.parentFilterGroupId ?? null,
  })),
  sorts: relationScope.sorts.flatMap((sort) => {
    const fieldName = toFieldName(sort.fieldMetadataId);

    if (!isDefined(fieldName)) {
      return [];
    }

    return [
      {
        fieldName,
        direction: sort.direction,
        subFieldName: sort.subFieldName ?? null,
        relationTargetFieldName: toFieldName(
          sort.relationTargetFieldMetadataId,
        ),
      },
    ];
  }),
  limit: relationScope.limit ?? null,
  aggregateOperation: relationScope.aggregateOperation ?? null,
});

export const toWidgetViewResult = ({
  view,
  flatFieldMetadataMaps,
}: {
  view: WidgetView;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}) => {
  const viewFilters = view.viewFilters ?? [];
  const toFieldName = (fieldMetadataId: string | null | undefined) =>
    findFieldMetadataNameById({ fieldMetadataId, flatFieldMetadataMaps });

  const anchorFilters = viewFilters.filter(isCurrentRecordViewFilter);
  const userFilters = sortByPositionInViewFilterGroup(
    viewFilters.filter((viewFilter) => !isCurrentRecordViewFilter(viewFilter)),
  );

  return {
    objectName: view.objectMetadata.nameSingular,
    layout: getRecordTableWidgetLayout(view.type),
    mainGroupByFieldName: toFieldName(view.mainGroupByFieldMetadataId),
    shouldHideEmptyGroups: view.shouldHideEmptyGroups,
    calendarFieldName: toFieldName(view.calendarFieldMetadataId),
    calendarEndFieldName: toFieldName(view.calendarEndFieldMetadataId),
    calendarLayout: view.calendarLayout,
    kanbanAggregateOperation: view.kanbanAggregateOperation,
    kanbanAggregateOperationFieldName: toFieldName(
      view.kanbanAggregateOperationFieldMetadataId,
    ),
    kanbanColumnWidth: view.kanbanColumnWidth,
    isScopedToCurrentRecord: isNonEmptyArray(anchorFilters),
    fields: (view.viewFields ?? [])
      .filter((field) => field.isActive)
      .sort((a, b) => a.position - b.position)
      .flatMap((viewField) => {
        const storedFlatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: viewField.fieldMetadataId,
          flatEntityMaps: flatFieldMetadataMaps,
        });

        if (!isDefined(storedFlatFieldMetadata)) {
          return [];
        }

        const flatFieldMetadata = resolveEffectiveFlatEntity({
          metadataName: 'fieldMetadata',
          flatEntity: storedFlatFieldMetadata,
        });

        if (!flatFieldMetadata.isActive) {
          return [];
        }

        return [
          {
            fieldName: flatFieldMetadata.name,
            label: viewField.label ?? flatFieldMetadata.label,
            isVisible: viewField.isVisible,
            size: viewField.size,
            aggregateOperation: viewField.aggregateOperation,
            relationTargetFieldName: toFieldName(
              viewField.relationTargetFieldMetadataId,
            ),
            relationScope: isDefined(viewField.relationScope)
              ? buildColumnRelationScopeOutput({
                  relationScope: viewField.relationScope,
                  toFieldName,
                })
              : null,
            ...(!viewField.isCanonical && { extraColumnId: viewField.id }),
          },
        ];
      }),
    filters: userFilters.flatMap((viewFilter) => {
      const fieldName = toFieldName(viewFilter.fieldMetadataId);

      if (!isDefined(fieldName)) {
        return [];
      }

      return [
        {
          id: viewFilter.id,
          fieldName,
          operand: viewFilter.operand,
          value: viewFilter.value,
          subFieldName: viewFilter.subFieldName,
          relationTargetFieldName: toFieldName(
            viewFilter.relationTargetFieldMetadataId,
          ),
          filterGroupId: viewFilter.viewFilterGroupId,
        },
      ];
    }),
    filterGroups: sortByPositionInViewFilterGroup(
      view.viewFilterGroups ?? [],
    ).map((viewFilterGroup) => ({
      id: viewFilterGroup.id,
      logicalOperator: viewFilterGroup.logicalOperator,
      parentFilterGroupId: viewFilterGroup.parentViewFilterGroupId ?? null,
    })),
    sorts: (view.viewSorts ?? []).flatMap((viewSort) => {
      const fieldName = toFieldName(viewSort.fieldMetadataId);

      if (!isDefined(fieldName)) {
        return [];
      }

      return [
        {
          fieldName,
          direction: viewSort.direction,
          subFieldName: viewSort.subFieldName ?? null,
          relationTargetFieldName: toFieldName(
            viewSort.relationTargetFieldMetadataId,
          ),
        },
      ];
    }),
  };
};
