import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type ViewFieldRelationScopeDTO } from 'src/engine/metadata-modules/view-field/dtos/view-field-relation-scope.dto';
import { type ViewDTO } from 'src/engine/metadata-modules/view/dtos/view.dto';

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

    // Nulls become undefined so unset values are left out of the output
    const toRelationScope = (relationScope: ViewFieldRelationScopeDTO) => ({
      filters: relationScope.filters.map((filter) => ({
        ...toFieldReferences(filter),
        operand: filter.operand,
        value: filter.value,
        subFieldName: filter.subFieldName ?? undefined,
        filterGroupId: filter.filterGroupId ?? undefined,
      })),
      filterGroups: relationScope.filterGroups.map((filterGroup) => ({
        id: filterGroup.id,
        logicalOperator: filterGroup.logicalOperator,
        parentFilterGroupId: filterGroup.parentFilterGroupId ?? undefined,
      })),
      sorts: relationScope.sorts.map((sort) => ({
        ...toFieldReferences(sort),
        direction: sort.direction,
        subFieldName: sort.subFieldName ?? undefined,
      })),
      limit: relationScope.limit ?? undefined,
      aggregateOperation: relationScope.aggregateOperation ?? undefined,
    });

    const fields = [...(view.viewFields ?? [])]
      .sort(byPosition)
      .map((viewField) => ({
        ...toFieldReferences(viewField),
        ...(!viewField.isCanonical && { isCanonical: false }),
        relationScope: isDefined(viewField.relationScope)
          ? toRelationScope(viewField.relationScope)
          : undefined,
        isVisible: viewField.isVisible,
        size: viewField.size,
        aggregateOperation: viewField.aggregateOperation ?? undefined,
        label: viewField.label ?? undefined,
      }));

    const filterGroups = (view.viewFilterGroups ?? []).map((filterGroup) => ({
      id: filterGroup.id,
      logicalOperator: filterGroup.logicalOperator,
      parentFilterGroupId: filterGroup.parentViewFilterGroupId ?? undefined,
    }));

    const filters = (view.viewFilters ?? []).map((viewFilter) => ({
      ...toFieldReferences(viewFilter),
      operand: viewFilter.operand,
      value: viewFilter.value,
      subFieldName: viewFilter.subFieldName ?? undefined,
      filterGroupId: viewFilter.viewFilterGroupId ?? undefined,
    }));

    // Sorts come by creation, which is their priority
    const sorts = (view.viewSorts ?? []).map((viewSort) => ({
      ...toFieldReferences(viewSort),
      direction: viewSort.direction,
      subFieldName: viewSort.subFieldName ?? undefined,
    }));

    const groups = [...(view.viewGroups ?? [])]
      .sort(byPosition)
      .map(({ fieldValue, isVisible }) => ({ fieldValue, isVisible }));

    return {
      id: view.id,
      objectName: findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: view.objectMetadataId,
        flatEntityMaps: flatObjectMetadataMaps,
      })?.nameSingular,
      name: view.name,
      icon: view.icon,
      type: view.type,
      isPrivate: view.isPrivate ?? undefined,
      mainGroupByFieldName: getFieldName(view.mainGroupByFieldMetadataId),
      kanbanAggregateOperation: view.kanbanAggregateOperation ?? undefined,
      kanbanAggregateOperationFieldName: getFieldName(
        view.kanbanAggregateOperationFieldMetadataId,
      ),
      calendarLayout: view.calendarLayout ?? undefined,
      calendarFieldName: getFieldName(view.calendarFieldMetadataId),
      calendarEndFieldName: getFieldName(view.calendarEndFieldMetadataId),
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
