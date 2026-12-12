import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type ViewFieldRelationScopeDTO } from 'src/engine/metadata-modules/view-field/dtos/view-field-relation-scope.dto';
import { type ViewDTO } from 'src/engine/metadata-modules/view/dtos/view.dto';

const omitNullValues = <TValue extends Record<string, unknown>>(
  value: TValue,
) =>
  Object.fromEntries(
    Object.entries(value).filter(([, entry]) => isDefined(entry)),
  ) as Partial<TValue>;

const byPosition = (
  first: { position: number },
  second: { position: number },
) => first.position - second.position;

// Shapes a view as save_view takes it, so get_view output can be sent back as is
@Injectable()
export class ViewToolOutputService {
  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async toSaveViewShape({
    view,
    workspaceId,
  }: {
    view: ViewDTO;
    workspaceId: string;
  }) {
    const { flatFieldMetadataMaps, flatObjectMetadataMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatFieldMetadataMaps', 'flatObjectMetadataMaps'],
        },
      );

    const getFieldName = (fieldMetadataId: string | null | undefined) =>
      isDefined(fieldMetadataId)
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: fieldMetadataId,
            flatEntityMaps: flatFieldMetadataMaps,
          })?.name
        : undefined;

    const toFieldReferences = ({
      fieldMetadataId,
      relationTargetFieldMetadataId,
    }: {
      fieldMetadataId: string;
      relationTargetFieldMetadataId?: string | null;
    }) => ({
      fieldName: getFieldName(fieldMetadataId),
      relationTargetFieldName: getFieldName(relationTargetFieldMetadataId),
    });

    const toRelationScope = (relationScope: ViewFieldRelationScopeDTO) =>
      omitNullValues({
        filters: relationScope.filters.map((filter) =>
          omitNullValues({
            ...toFieldReferences(filter),
            operand: filter.operand,
            value: filter.value,
            subFieldName: filter.subFieldName,
            filterGroupId: filter.filterGroupId,
          }),
        ),
        filterGroups: relationScope.filterGroups.map((filterGroup) =>
          omitNullValues({
            id: filterGroup.id,
            logicalOperator: filterGroup.logicalOperator,
            parentFilterGroupId: filterGroup.parentFilterGroupId,
          }),
        ),
        sorts: relationScope.sorts.map((sort) =>
          omitNullValues({
            ...toFieldReferences(sort),
            direction: sort.direction,
            subFieldName: sort.subFieldName,
          }),
        ),
        limit: relationScope.limit,
        aggregateOperation: relationScope.aggregateOperation,
      });

    const fields = [...(view.viewFields ?? [])]
      .sort(byPosition)
      .map((viewField) =>
        omitNullValues({
          ...toFieldReferences(viewField),
          ...(!viewField.isCanonical && { isCanonical: false }),
          relationScope: isDefined(viewField.relationScope)
            ? toRelationScope(viewField.relationScope)
            : undefined,
          isVisible: viewField.isVisible,
          size: viewField.size,
          aggregateOperation: viewField.aggregateOperation,
          label: viewField.label,
        }),
      );

    const filterGroups = (view.viewFilterGroups ?? []).map((filterGroup) =>
      omitNullValues({
        id: filterGroup.id,
        logicalOperator: filterGroup.logicalOperator,
        parentFilterGroupId: filterGroup.parentViewFilterGroupId,
      }),
    );

    const filters = (view.viewFilters ?? []).map((viewFilter) =>
      omitNullValues({
        ...toFieldReferences(viewFilter),
        operand: viewFilter.operand,
        value: viewFilter.value,
        subFieldName: viewFilter.subFieldName,
        filterGroupId: viewFilter.viewFilterGroupId,
      }),
    );

    // Sorts come by creation, which is their priority
    const sorts = (view.viewSorts ?? []).map((viewSort) =>
      omitNullValues({
        ...toFieldReferences(viewSort),
        direction: viewSort.direction,
        subFieldName: viewSort.subFieldName,
      }),
    );

    const groups = [...(view.viewGroups ?? [])]
      .sort(byPosition)
      .map(({ fieldValue, isVisible }) => ({ fieldValue, isVisible }));

    return {
      ...omitNullValues({
        id: view.id,
        objectName: findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: view.objectMetadataId,
          flatEntityMaps: flatObjectMetadataMaps,
        })?.nameSingular,
        name: view.name,
        icon: view.icon,
        type: view.type,
        isPrivate: view.isPrivate,
        mainGroupByFieldName: getFieldName(view.mainGroupByFieldMetadataId),
        kanbanAggregateOperation: view.kanbanAggregateOperation,
        kanbanAggregateOperationFieldName: getFieldName(
          view.kanbanAggregateOperationFieldMetadataId,
        ),
        calendarLayout: view.calendarLayout,
        calendarFieldName: getFieldName(view.calendarFieldMetadataId),
        calendarEndFieldName: getFieldName(view.calendarEndFieldMetadataId),
      }),
      ...(groups.length > 0 && {
        shouldHideEmptyGroups: view.shouldHideEmptyGroups,
      }),
      fields,
      filterGroups,
      filters,
      sorts,
      ...(groups.length > 0 && { groups }),
    };
  }
}
