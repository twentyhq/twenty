import { ViewFilterOperand, type ViewSortDirection } from 'twenty-shared/types';
import {
  isCurrentRecordViewFilter,
  isDefined,
  isRecordTableWidgetViewType,
} from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { fromCreateViewFieldInputToFlatViewFieldToCreate } from 'src/engine/metadata-modules/flat-view-field/utils/from-create-view-field-input-to-flat-view-field-to-create.util';
import { fromCreateViewFilterInputToFlatViewFilterToCreate } from 'src/engine/metadata-modules/flat-view-filter/utils/from-create-view-filter-input-to-flat-view-filter-to-create.util';
import { fromCreateViewSortInputToFlatViewSortToCreate } from 'src/engine/metadata-modules/flat-view-sort/utils/from-create-view-sort-input-to-flat-view-sort-to-create.util';
import { type ViewFilterValue } from 'src/engine/metadata-modules/view-filter/types/view-filter-value.type';
import { splitEntitiesByRemovalStrategy } from 'src/engine/metadata-modules/flat-entity/utils/split-entities-by-removal-strategy.util';
import { isSameCanonicalViewField } from 'src/engine/metadata-modules/flat-view-field/utils/is-same-canonical-view-field.util';
import { isSameViewSort } from 'src/engine/metadata-modules/flat-view-sort/utils/is-same-view-sort.util';
import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';
import { replaceFlatEntities } from 'src/engine/metadata-modules/overrides/utils/replace-flat-entities.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';

// Resolved children specs (field names already resolved to fieldMetadataId)
export type CompleteViewFieldSpec = {
  fieldMetadataId: string;
  isVisible: boolean;
  size: number;
};

export type CompleteViewFilterSpec = {
  fieldMetadataId: string;
  operand: ViewFilterOperand;
  value: ViewFilterValue;
  subFieldName?: string;
};

export type CompleteViewSortSpec = {
  fieldMetadataId: string;
  direction: ViewSortDirection;
};

type BuildCompleteViewChildrenFlatOperationsArgs = {
  viewId: string;
  flatApplication: FlatApplication;
  fields?: CompleteViewFieldSpec[];
  filters?: CompleteViewFilterSpec[];
  sorts?: CompleteViewSortSpec[];
} & Pick<
  AllFlatEntityMaps,
  | 'flatFieldMetadataMaps'
  | 'flatViewMaps'
  | 'flatViewFieldMaps'
  | 'flatViewFilterMaps'
  | 'flatViewSortMaps'
  | 'flatViewFieldGroupMaps'
  | 'flatViewFilterGroupMaps'
>;

const isCurrentRecordScopeFilter = (filter: {
  operand: ViewFilterOperand;
  value: ViewFilterValue;
}) =>
  filter.operand === ViewFilterOperand.IS &&
  isCurrentRecordViewFilter({
    value: filter.value,
    isExclusiveSelectionRequired: true,
  });

type CompleteViewChildrenFlatOperations = {
  viewField?: FlatEntityToCreateDeleteUpdate<'viewField'>;
  viewFilter?: FlatEntityToCreateDeleteUpdate<'viewFilter'>;
  viewSort?: FlatEntityToCreateDeleteUpdate<'viewSort'>;
};

export const buildCompleteViewChildrenFlatOperations = ({
  viewId,
  flatApplication,
  flatFieldMetadataMaps,
  flatViewMaps,
  flatViewFieldMaps,
  flatViewFilterMaps,
  flatViewSortMaps,
  flatViewFieldGroupMaps,
  flatViewFilterGroupMaps,
  fields,
  filters,
  sorts,
}: BuildCompleteViewChildrenFlatOperationsArgs): CompleteViewChildrenFlatOperations => {
  const operations: CompleteViewChildrenFlatOperations = {};

  if (isDefined(fields)) {
    const existingFlatViewFields = Object.values(
      flatViewFieldMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        (flatViewField) =>
          flatViewField.viewId === viewId &&
          isFlatEntityActive({
            metadataName: 'viewField',
            flatEntity: flatViewField,
          }),
      );

    const flatViewFieldsToCreate = fields.map((field, index) =>
      fromCreateViewFieldInputToFlatViewFieldToCreate({
        createViewFieldInput: {
          viewId,
          fieldMetadataId: field.fieldMetadataId,
          isVisible: field.isVisible,
          size: field.size,
          position: index,
        },
        flatApplication,
        flatFieldMetadataMaps,
        flatViewMaps,
        flatViewFieldGroupMaps,
      }),
    );

    operations.viewField = replaceFlatEntities({
      metadataName: 'viewField',
      flatEntitiesToRemove: existingFlatViewFields,
      flatEntitiesToCreate: flatViewFieldsToCreate,
      flatEntityMaps: flatViewFieldMaps,
      isSameElement: isSameCanonicalViewField,
      workspaceCustomApplicationUniversalIdentifier:
        flatApplication.universalIdentifier,
    });
  }

  if (isDefined(filters)) {
    const existingFlatViewFilters = Object.values(
      flatViewFilterMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        (flatViewFilter) =>
          flatViewFilter.viewId === viewId &&
          isFlatEntityActive({
            metadataName: 'viewFilter',
            flatEntity: flatViewFilter,
          }),
      );
    const flatView = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: viewId,
      flatEntityMaps: flatViewMaps,
    });
    const keptFlatViewFilters =
      isDefined(flatView) && isRecordTableWidgetViewType(flatView.type)
        ? existingFlatViewFilters.filter((flatViewFilter) =>
            isCurrentRecordScopeFilter(
              resolveEffectiveFlatEntity({
                metadataName: 'viewFilter',
                flatEntity: flatViewFilter,
              }),
            ),
          )
        : [];
    const keptFieldMetadataIds = new Set(
      keptFlatViewFilters.map((flatViewFilter) =>
        resolveEffectiveFlatEntityProperty({
          metadataName: 'viewFilter',
          flatEntity: flatViewFilter,
          property: 'fieldMetadataId',
        }),
      ),
    );

    const flatViewFiltersToCreate = filters
      .filter(
        (filter) =>
          !keptFieldMetadataIds.has(filter.fieldMetadataId) ||
          !isCurrentRecordScopeFilter(filter),
      )
      .map((filter) =>
        fromCreateViewFilterInputToFlatViewFilterToCreate({
          createViewFilterInput: {
            viewId,
            fieldMetadataId: filter.fieldMetadataId,
            operand: filter.operand,
            value: filter.value,
            subFieldName: filter.subFieldName,
          },
          flatApplication,
          flatFieldMetadataMaps,
          flatViewMaps,
          flatViewFilterGroupMaps,
        }),
      );

    const { toHardDelete, toDeactivate } = splitEntitiesByRemovalStrategy({
      metadataName: 'viewFilter',
      entitiesToRemove: existingFlatViewFilters.filter(
        (flatViewFilter) => !keptFlatViewFilters.includes(flatViewFilter),
      ),
      workspaceCustomApplicationUniversalIdentifier:
        flatApplication.universalIdentifier,
      now: new Date().toISOString(),
    });

    operations.viewFilter = {
      flatEntityToCreate: flatViewFiltersToCreate,
      flatEntityToDelete: toHardDelete,
      flatEntityToUpdate: toDeactivate,
    };
  }

  if (isDefined(sorts)) {
    const existingFlatViewSorts = Object.values(
      flatViewSortMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        (flatViewSort) =>
          flatViewSort.viewId === viewId &&
          isFlatEntityActive({
            metadataName: 'viewSort',
            flatEntity: flatViewSort,
          }),
      );

    const flatViewSortsToCreate = sorts.map((sort) =>
      fromCreateViewSortInputToFlatViewSortToCreate({
        createViewSortInput: {
          viewId,
          fieldMetadataId: sort.fieldMetadataId,
          direction: sort.direction,
        },
        flatApplication,
        flatFieldMetadataMaps,
        flatViewMaps,
      }),
    );

    operations.viewSort = replaceFlatEntities({
      metadataName: 'viewSort',
      flatEntitiesToRemove: existingFlatViewSorts,
      flatEntitiesToCreate: flatViewSortsToCreate,
      flatEntityMaps: flatViewSortMaps,
      isSameElement: isSameViewSort,
      workspaceCustomApplicationUniversalIdentifier:
        flatApplication.universalIdentifier,
    });
  }

  return operations;
};
