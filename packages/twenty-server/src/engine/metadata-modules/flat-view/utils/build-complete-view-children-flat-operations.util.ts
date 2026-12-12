import { t } from '@lingui/core/macro';
import {
  type AggregateOperations,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  type ViewSortDirection,
} from 'twenty-shared/types';
import {
  isCurrentRecordViewFilter,
  isDefined,
  isRecordTableWidgetViewType,
} from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { DEFAULT_VIEW_FIELD_SIZE } from 'src/engine/metadata-modules/flat-view-field/constants/default-view-field-size.constant';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { fromCreateViewFieldInputToFlatViewFieldToCreate } from 'src/engine/metadata-modules/flat-view-field/utils/from-create-view-field-input-to-flat-view-field-to-create.util';
import { fromUpdateViewFieldInputToFlatViewFieldToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-field/utils/from-update-view-field-input-to-flat-view-field-to-update-or-throw.util';
import { type FlatViewFilterGroup } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group.type';
import { fromCreateViewFilterGroupInputToFlatViewFilterGroupToCreate } from 'src/engine/metadata-modules/flat-view-filter-group/utils/from-create-view-filter-group-input-to-flat-view-filter-group-to-create.util';
import { fromUpdateViewFilterGroupInputToFlatViewFilterGroupToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-filter-group/utils/from-update-view-filter-group-input-to-flat-view-filter-group-to-update-or-throw.util';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { fromCreateViewFilterInputToFlatViewFilterToCreate } from 'src/engine/metadata-modules/flat-view-filter/utils/from-create-view-filter-input-to-flat-view-filter-to-create.util';
import { fromUpdateViewFilterInputToFlatViewFilterToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-filter/utils/from-update-view-filter-input-to-flat-view-filter-to-update-or-throw.util';
import { fromUpdateViewGroupInputToFlatViewGroupToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-group/utils/from-update-view-group-input-to-flat-view-group-to-update-or-throw.util';
import { fromCreateViewSortInputToFlatViewSortToCreate } from 'src/engine/metadata-modules/flat-view-sort/utils/from-create-view-sort-input-to-flat-view-sort-to-create.util';
import { fromUpdateViewSortInputToFlatViewSortToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-sort/utils/from-update-view-sort-input-to-flat-view-sort-to-update-or-throw.util';
import { type ViewFieldRelationScopeInput } from 'src/engine/metadata-modules/view-field/dtos/inputs/view-field-relation-scope.input';
import { type ViewFilterValue } from 'src/engine/metadata-modules/view-filter/types/view-filter-value.type';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';

// Children specs with field names already resolved to fieldMetadataId
export type CompleteViewFieldSpec = {
  fieldMetadataId: string;
  isCanonical?: boolean;
  relationTargetFieldMetadataId?: string;
  relationScope?: ViewFieldRelationScopeInput | null;
  isVisible?: boolean;
  size?: number;
  aggregateOperation?: AggregateOperations | null;
  label?: string | null;
};

// `id` is an existing filter group id, or a caller-chosen key for a new group
export type CompleteViewFilterGroupSpec = {
  id: string;
  logicalOperator: ViewFilterGroupLogicalOperator;
  parentFilterGroupId?: string;
};

export type CompleteViewFilterSpec = {
  fieldMetadataId: string;
  relationTargetFieldMetadataId?: string;
  operand: ViewFilterOperand;
  value: ViewFilterValue;
  subFieldName?: string;
  filterGroupId?: string;
};

export type CompleteViewSortSpec = {
  fieldMetadataId: string;
  relationTargetFieldMetadataId?: string;
  direction: ViewSortDirection;
  subFieldName?: string;
};

export type CompleteViewGroupSpec = {
  fieldValue: string;
  isVisible: boolean;
};

type CompleteViewChildrenMaps = Pick<
  AllFlatEntityMaps,
  | 'flatFieldMetadataMaps'
  | 'flatViewMaps'
  | 'flatViewFieldMaps'
  | 'flatViewFilterMaps'
  | 'flatViewFilterGroupMaps'
  | 'flatViewSortMaps'
  | 'flatViewGroupMaps'
  | 'flatViewFieldGroupMaps'
>;

type BuildCompleteViewChildrenFlatOperationsArgs = {
  viewId: string;
  flatApplication: FlatApplication;
  // View groups the view update itself creates or deletes (group-by change)
  viewGroupOperations?: FlatEntityToCreateDeleteUpdate<'viewGroup'>;
  fields?: CompleteViewFieldSpec[];
  filterGroups?: CompleteViewFilterGroupSpec[];
  filters?: CompleteViewFilterSpec[];
  sorts?: CompleteViewSortSpec[];
  viewGroups?: CompleteViewGroupSpec[];
} & CompleteViewChildrenMaps;

type CompleteViewChildrenFlatOperations = {
  viewField?: FlatEntityToCreateDeleteUpdate<'viewField'>;
  viewFilterGroup?: FlatEntityToCreateDeleteUpdate<'viewFilterGroup'>;
  viewFilter?: FlatEntityToCreateDeleteUpdate<'viewFilter'>;
  viewSort?: FlatEntityToCreateDeleteUpdate<'viewSort'>;
  viewGroup?: FlatEntityToCreateDeleteUpdate<'viewGroup'>;
};

const isCurrentRecordScopeFilter = (filter: {
  operand: ViewFilterOperand;
  value: ViewFilterValue;
}) =>
  filter.operand === ViewFilterOperand.IS &&
  isCurrentRecordViewFilter({
    value: filter.value,
    isExclusiveSelectionRequired: true,
  });

const findViewChildren = <TFlatEntity extends { viewId: string }>(
  flatEntityMaps: {
    byUniversalIdentifier: Partial<Record<string, TFlatEntity>>;
  },
  viewId: string,
): TFlatEntity[] =>
  Object.values(flatEntityMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter((flatEntity) => flatEntity.viewId === viewId);

// Consumes the first matching existing row so a declarative list updates rows in place
const takeFirstMatch = <TFlatEntity>(
  candidates: TFlatEntity[],
  isMatch: (candidate: TFlatEntity) => boolean,
): TFlatEntity | undefined => {
  const index = candidates.findIndex(isMatch);

  return index === -1 ? undefined : candidates.splice(index, 1)[0];
};

const withExtraUniversalIdentifiers = <
  TFlatEntityMaps extends {
    universalIdentifierById: Partial<Record<string, string>>;
  },
>(
  flatEntityMaps: TFlatEntityMaps,
  extraUniversalIdentifierById: Record<string, string>,
): TFlatEntityMaps => ({
  ...flatEntityMaps,
  universalIdentifierById: {
    ...flatEntityMaps.universalIdentifierById,
    ...extraUniversalIdentifierById,
  },
});

const buildViewFieldOperations = ({
  viewId,
  flatApplication,
  fields,
  flatFieldMetadataMaps,
  flatViewMaps,
  flatViewFieldMaps,
  flatViewFieldGroupMaps,
}: {
  viewId: string;
  flatApplication: FlatApplication;
  fields: CompleteViewFieldSpec[];
} & CompleteViewChildrenMaps): FlatEntityToCreateDeleteUpdate<'viewField'> => {
  const unmatchedFlatViewFields = findViewChildren<FlatViewField>(
    flatViewFieldMaps,
    viewId,
  );

  const operations: FlatEntityToCreateDeleteUpdate<'viewField'> = {
    flatEntityToCreate: [],
    flatEntityToUpdate: [],
    flatEntityToDelete: [],
  };

  fields.forEach((field, position) => {
    const isCanonical = field.isCanonical ?? true;
    // A field has one canonical column; its extra columns match in order
    const existingFlatViewField = takeFirstMatch(
      unmatchedFlatViewFields,
      (flatViewField) =>
        flatViewField.fieldMetadataId === field.fieldMetadataId &&
        flatViewField.isCanonical === isCanonical &&
        (isCanonical ||
          (flatViewField.relationTargetFieldMetadataId ?? undefined) ===
            field.relationTargetFieldMetadataId),
    );

    if (!isDefined(existingFlatViewField)) {
      operations.flatEntityToCreate.push(
        fromCreateViewFieldInputToFlatViewFieldToCreate({
          createViewFieldInput: {
            viewId,
            fieldMetadataId: field.fieldMetadataId,
            isVisible: field.isVisible ?? true,
            size: field.size ?? DEFAULT_VIEW_FIELD_SIZE,
            position,
            aggregateOperation: field.aggregateOperation ?? undefined,
            label: field.label ?? undefined,
            isCanonical,
            relationTargetFieldMetadataId: field.relationTargetFieldMetadataId,
            relationScope: field.relationScope ?? undefined,
          },
          flatApplication,
          flatFieldMetadataMaps,
          flatViewMaps,
          flatViewFieldGroupMaps,
        }),
      );

      return;
    }

    operations.flatEntityToUpdate.push(
      fromUpdateViewFieldInputToFlatViewFieldToUpdateOrThrow({
        updateViewFieldInput: {
          id: existingFlatViewField.id,
          update: {
            position,
            ...(isDefined(field.isVisible) && { isVisible: field.isVisible }),
            ...(isDefined(field.size) && { size: field.size }),
            ...(field.aggregateOperation !== undefined && {
              aggregateOperation: field.aggregateOperation,
            }),
            ...(field.label !== undefined && { label: field.label }),
            ...(field.relationScope !== undefined && {
              relationScope: field.relationScope,
            }),
          },
        },
        flatViewFieldMaps,
        flatViewFieldGroupMaps,
        flatFieldMetadataMaps,
        callerApplicationUniversalIdentifier:
          flatApplication.universalIdentifier,
        workspaceCustomApplicationUniversalIdentifier:
          flatApplication.universalIdentifier,
      }),
    );
  });

  operations.flatEntityToDelete = unmatchedFlatViewFields;

  return operations;
};

const sortFilterGroupsParentFirst = (
  filterGroups: CompleteViewFilterGroupSpec[],
): CompleteViewFilterGroupSpec[] => {
  const filterGroupIds = new Set(filterGroups.map(({ id }) => id));
  const rootFilterGroups = filterGroups.filter(
    ({ parentFilterGroupId }) => !isDefined(parentFilterGroupId),
  );

  // Record queries read only one top-level group
  if (rootFilterGroups.length > 1) {
    throw new ViewException(
      t`filterGroups can have only one group without parentFilterGroupId; nest the others under it`,
      ViewExceptionCode.INVALID_VIEW_DATA,
    );
  }

  const sortedFilterGroups: CompleteViewFilterGroupSpec[] = [];
  const placedFilterGroupIds = new Set<string>();
  let remainingFilterGroups = filterGroups;

  while (remainingFilterGroups.length > 0) {
    const placeableFilterGroups = remainingFilterGroups.filter(
      ({ parentFilterGroupId }) =>
        !isDefined(parentFilterGroupId) ||
        placedFilterGroupIds.has(parentFilterGroupId),
    );

    if (placeableFilterGroups.length === 0) {
      const [{ id: filterGroupId, parentFilterGroupId = '' }] =
        remainingFilterGroups;

      throw new ViewException(
        filterGroupIds.has(parentFilterGroupId)
          ? t`Filter groups cannot contain each other`
          : t`Filter group "${filterGroupId}" has parentFilterGroupId "${parentFilterGroupId}", which is not in filterGroups`,
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    placeableFilterGroups.forEach((filterGroup) => {
      sortedFilterGroups.push(filterGroup);
      placedFilterGroupIds.add(filterGroup.id);
    });
    remainingFilterGroups = remainingFilterGroups.filter(
      ({ id }) => !placedFilterGroupIds.has(id),
    );
  }

  return sortedFilterGroups;
};

const buildViewFilterAndFilterGroupOperations = ({
  viewId,
  flatApplication,
  filters,
  filterGroups,
  flatFieldMetadataMaps,
  flatViewMaps,
  flatViewFilterMaps,
  flatViewFilterGroupMaps,
}: {
  viewId: string;
  flatApplication: FlatApplication;
  filters: CompleteViewFilterSpec[];
  filterGroups: CompleteViewFilterGroupSpec[];
} & CompleteViewChildrenMaps): Pick<
  CompleteViewChildrenFlatOperations,
  'viewFilter' | 'viewFilterGroup'
> => {
  const existingFlatViewFilterGroupById = new Map(
    findViewChildren<FlatViewFilterGroup>(flatViewFilterGroupMaps, viewId).map(
      (flatViewFilterGroup) => [flatViewFilterGroup.id, flatViewFilterGroup],
    ),
  );

  // New groups get their id up front so children can point at them before
  // the migration runs
  const filterGroupIdByReference = new Map(
    filterGroups.map(({ id }) => [
      id,
      existingFlatViewFilterGroupById.has(id) ? id : v4(),
    ]),
  );

  const resolveFilterGroupIdOrThrow = (reference: string | undefined) => {
    if (!isDefined(reference)) {
      return null;
    }

    const filterGroupId = filterGroupIdByReference.get(reference);

    if (!isDefined(filterGroupId)) {
      throw new ViewException(
        t`Filter group "${reference}" is not in filterGroups`,
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    return filterGroupId;
  };

  const newFilterGroupUniversalIdentifierById = Object.fromEntries(
    [...filterGroupIdByReference.values()]
      .filter((id) => !existingFlatViewFilterGroupById.has(id))
      .map((id) => [id, id]),
  );
  const flatViewFilterGroupMapsWithNewGroups = withExtraUniversalIdentifiers(
    flatViewFilterGroupMaps,
    newFilterGroupUniversalIdentifierById,
  );

  // Filters and sub-groups share one ordering inside their parent group
  const nextPositionByParent = new Map<string | null, number>();
  const takeNextPosition = (parentFilterGroupId: string | null) => {
    const position = nextPositionByParent.get(parentFilterGroupId) ?? 0;

    nextPositionByParent.set(parentFilterGroupId, position + 1);

    return position;
  };

  const viewFilterGroup: FlatEntityToCreateDeleteUpdate<'viewFilterGroup'> = {
    flatEntityToCreate: [],
    flatEntityToUpdate: [],
    flatEntityToDelete: [],
  };

  for (const filterGroup of sortFilterGroupsParentFirst(filterGroups)) {
    const filterGroupId = resolveFilterGroupIdOrThrow(filterGroup.id);
    const parentViewFilterGroupId = resolveFilterGroupIdOrThrow(
      filterGroup.parentFilterGroupId,
    );
    const positionInViewFilterGroup = isDefined(parentViewFilterGroupId)
      ? takeNextPosition(parentViewFilterGroupId)
      : null;

    if (existingFlatViewFilterGroupById.has(filterGroup.id)) {
      viewFilterGroup.flatEntityToUpdate.push(
        fromUpdateViewFilterGroupInputToFlatViewFilterGroupToUpdateOrThrow({
          updateViewFilterGroupInput: {
            id: filterGroup.id,
            logicalOperator: filterGroup.logicalOperator,
            parentViewFilterGroupId,
            positionInViewFilterGroup,
          },
          flatViewFilterGroupMaps: flatViewFilterGroupMapsWithNewGroups,
        }),
      );

      continue;
    }

    viewFilterGroup.flatEntityToCreate.push(
      fromCreateViewFilterGroupInputToFlatViewFilterGroupToCreate({
        createViewFilterGroupInput: {
          id: filterGroupId ?? undefined,
          viewId,
          logicalOperator: filterGroup.logicalOperator,
          parentViewFilterGroupId: parentViewFilterGroupId ?? undefined,
          positionInViewFilterGroup: positionInViewFilterGroup ?? undefined,
        },
        flatApplication,
        flatViewMaps,
        flatViewFilterGroupMaps: flatViewFilterGroupMapsWithNewGroups,
      }),
    );
  }

  const keptFilterGroupIds = new Set(filterGroupIdByReference.values());

  viewFilterGroup.flatEntityToDelete = [
    ...existingFlatViewFilterGroupById.values(),
  ].filter(({ id }) => !keptFilterGroupIds.has(id));

  const flatView = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: viewId,
    flatEntityMaps: flatViewMaps,
  });
  const isWidgetView =
    isDefined(flatView) && isRecordTableWidgetViewType(flatView.type);
  const existingFlatViewFilters = findViewChildren<FlatViewFilter>(
    flatViewFilterMaps,
    viewId,
  );
  // A widget's current-record filter only ever matches itself, so no ordinary filter can overwrite it
  const unmatchedScopeFlatViewFilters = isWidgetView
    ? existingFlatViewFilters.filter(isCurrentRecordScopeFilter)
    : [];
  const unmatchedFlatViewFilters = existingFlatViewFilters.filter(
    (flatViewFilter) => !unmatchedScopeFlatViewFilters.includes(flatViewFilter),
  );

  const viewFilter: FlatEntityToCreateDeleteUpdate<'viewFilter'> = {
    flatEntityToCreate: [],
    flatEntityToUpdate: [],
    flatEntityToDelete: [],
  };

  for (const filter of filters) {
    const viewFilterGroupId = resolveFilterGroupIdOrThrow(filter.filterGroupId);
    const positionInViewFilterGroup = isDefined(viewFilterGroupId)
      ? takeNextPosition(viewFilterGroupId)
      : null;
    const existingFlatViewFilter = takeFirstMatch(
      isWidgetView && isCurrentRecordScopeFilter(filter)
        ? unmatchedScopeFlatViewFilters
        : unmatchedFlatViewFilters,
      ({ fieldMetadataId, subFieldName, relationTargetFieldMetadataId }) =>
        fieldMetadataId === filter.fieldMetadataId &&
        (subFieldName ?? undefined) === filter.subFieldName &&
        (relationTargetFieldMetadataId ?? undefined) ===
          filter.relationTargetFieldMetadataId,
    );

    if (!isDefined(existingFlatViewFilter)) {
      viewFilter.flatEntityToCreate.push(
        fromCreateViewFilterInputToFlatViewFilterToCreate({
          createViewFilterInput: {
            viewId,
            fieldMetadataId: filter.fieldMetadataId,
            operand: filter.operand,
            value: filter.value,
            subFieldName: filter.subFieldName,
            relationTargetFieldMetadataId: filter.relationTargetFieldMetadataId,
            viewFilterGroupId: viewFilterGroupId ?? undefined,
            positionInViewFilterGroup: positionInViewFilterGroup ?? undefined,
          },
          flatApplication,
          flatFieldMetadataMaps,
          flatViewMaps,
          flatViewFilterGroupMaps: flatViewFilterGroupMapsWithNewGroups,
        }),
      );

      continue;
    }

    viewFilter.flatEntityToUpdate.push(
      fromUpdateViewFilterInputToFlatViewFilterToUpdateOrThrow({
        updateViewFilterInput: {
          id: existingFlatViewFilter.id,
          update: {
            operand: filter.operand,
            value: filter.value,
            viewFilterGroupId,
            positionInViewFilterGroup,
          },
        },
        flatViewFilterMaps,
        flatFieldMetadataMaps,
        flatViewFilterGroupMaps: flatViewFilterGroupMapsWithNewGroups,
      }),
    );
  }

  // A widget view keeps the filter scoping it to the open record
  unmatchedScopeFlatViewFilters
    .filter(
      ({ viewFilterGroupId }) =>
        isDefined(viewFilterGroupId) &&
        !keptFilterGroupIds.has(viewFilterGroupId),
    )
    .forEach((flatViewFilter) =>
      viewFilter.flatEntityToUpdate.push(
        fromUpdateViewFilterInputToFlatViewFilterToUpdateOrThrow({
          updateViewFilterInput: {
            id: flatViewFilter.id,
            update: {
              viewFilterGroupId: null,
              positionInViewFilterGroup: null,
            },
          },
          flatViewFilterMaps,
          flatFieldMetadataMaps,
          flatViewFilterGroupMaps,
        }),
      ),
    );

  viewFilter.flatEntityToDelete = unmatchedFlatViewFilters;

  return { viewFilter, viewFilterGroup };
};

const buildViewSortOperations = ({
  viewId,
  flatApplication,
  sorts,
  flatFieldMetadataMaps,
  flatViewMaps,
  flatViewSortMaps,
}: {
  viewId: string;
  flatApplication: FlatApplication;
  sorts: CompleteViewSortSpec[];
} & CompleteViewChildrenMaps): FlatEntityToCreateDeleteUpdate<'viewSort'> => {
  const unmatchedFlatViewSorts = findViewChildren(flatViewSortMaps, viewId);
  // The view cache lists sorts by creation, which is their priority
  const existingFlatViewSortIds =
    findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: viewId,
      flatEntityMaps: flatViewMaps,
    })?.viewSortIds ?? [];
  let lastKeptExistingSortIndex = -1;
  let isRecreatingRemainingSorts = false;

  const operations: FlatEntityToCreateDeleteUpdate<'viewSort'> = {
    flatEntityToCreate: [],
    flatEntityToUpdate: [],
    flatEntityToDelete: [],
  };

  for (const sort of sorts) {
    const existingFlatViewSort = isRecreatingRemainingSorts
      ? undefined
      : takeFirstMatch(
          unmatchedFlatViewSorts,
          ({ fieldMetadataId }) => fieldMetadataId === sort.fieldMetadataId,
        );
    const existingSortIndex = isDefined(existingFlatViewSort)
      ? existingFlatViewSortIds.indexOf(existingFlatViewSort.id)
      : -1;

    // Priority cannot be edited, so from the first sort out of order on, sorts are recreated
    if (
      isDefined(existingFlatViewSort) &&
      existingSortIndex > lastKeptExistingSortIndex
    ) {
      lastKeptExistingSortIndex = existingSortIndex;
      operations.flatEntityToUpdate.push(
        fromUpdateViewSortInputToFlatViewSortToUpdateOrThrow({
          updateViewSortInput: {
            id: existingFlatViewSort.id,
            update: {
              direction: sort.direction,
              subFieldName: sort.subFieldName ?? null,
              relationTargetFieldMetadataId:
                sort.relationTargetFieldMetadataId ?? null,
            },
          },
          flatViewSortMaps,
          flatFieldMetadataMaps,
        }),
      );

      continue;
    }

    if (isDefined(existingFlatViewSort)) {
      unmatchedFlatViewSorts.push(existingFlatViewSort);
    }
    isRecreatingRemainingSorts = true;

    operations.flatEntityToCreate.push(
      fromCreateViewSortInputToFlatViewSortToCreate({
        createViewSortInput: {
          viewId,
          fieldMetadataId: sort.fieldMetadataId,
          direction: sort.direction,
          subFieldName: sort.subFieldName,
          relationTargetFieldMetadataId: sort.relationTargetFieldMetadataId,
        },
        flatApplication,
        flatFieldMetadataMaps,
        flatViewMaps,
      }),
    );
  }

  operations.flatEntityToDelete = unmatchedFlatViewSorts;

  return operations;
};

// Listed groups are shown in the given order; the others are hidden after them
const buildViewGroupOperations = ({
  viewId,
  viewGroups,
  viewGroupOperations,
  flatViewGroupMaps,
}: {
  viewId: string;
  viewGroups: CompleteViewGroupSpec[];
  viewGroupOperations: FlatEntityToCreateDeleteUpdate<'viewGroup'>;
} & CompleteViewChildrenMaps): FlatEntityToCreateDeleteUpdate<'viewGroup'> => {
  const deletedUniversalIdentifiers = new Set(
    viewGroupOperations.flatEntityToDelete.map(
      ({ universalIdentifier }) => universalIdentifier,
    ),
  );
  const existingFlatViewGroups = findViewChildren(
    flatViewGroupMaps,
    viewId,
  ).filter(
    ({ universalIdentifier }) =>
      !deletedUniversalIdentifiers.has(universalIdentifier),
  );
  const createdFlatViewGroups = viewGroupOperations.flatEntityToCreate;

  const availableFieldValues = [
    ...existingFlatViewGroups,
    ...createdFlatViewGroups,
  ].map(({ fieldValue }) => fieldValue);

  if (availableFieldValues.length === 0) {
    throw new ViewException(
      t`groups needs a view grouped by a field (mainGroupByFieldName)`,
      ViewExceptionCode.INVALID_VIEW_DATA,
    );
  }

  const unknownViewGroup = viewGroups.find(
    ({ fieldValue }) => !availableFieldValues.includes(fieldValue),
  );

  if (isDefined(unknownViewGroup)) {
    const unknownFieldValue = unknownViewGroup.fieldValue;
    const availableFieldValueList = availableFieldValues
      .map((fieldValue) => `"${fieldValue}"`)
      .join(', ');

    throw new ViewException(
      t`View group "${unknownFieldValue}" does not exist. Available values: ${availableFieldValueList}`,
      ViewExceptionCode.INVALID_VIEW_DATA,
    );
  }

  const listedFieldValues = viewGroups.map(({ fieldValue }) => fieldValue);
  const getNextState = ({
    fieldValue,
    currentPosition,
  }: {
    fieldValue: string;
    currentPosition: number;
  }) => {
    const listedIndex = listedFieldValues.indexOf(fieldValue);

    return listedIndex === -1
      ? {
          isVisible: false,
          position: listedFieldValues.length + currentPosition,
        }
      : { isVisible: viewGroups[listedIndex].isVisible, position: listedIndex };
  };

  return {
    flatEntityToCreate: createdFlatViewGroups.map((flatViewGroup) => ({
      ...flatViewGroup,
      ...getNextState({
        fieldValue: flatViewGroup.fieldValue,
        currentPosition: flatViewGroup.position,
      }),
    })),
    flatEntityToUpdate: [
      ...viewGroupOperations.flatEntityToUpdate,
      ...existingFlatViewGroups.map((flatViewGroup) =>
        fromUpdateViewGroupInputToFlatViewGroupToUpdateOrThrow({
          updateViewGroupInput: {
            id: flatViewGroup.id,
            update: getNextState({
              fieldValue: flatViewGroup.fieldValue,
              currentPosition: flatViewGroup.position,
            }),
          },
          flatViewGroupMaps,
        }),
      ),
    ],
    flatEntityToDelete: viewGroupOperations.flatEntityToDelete,
  };
};

export const buildCompleteViewChildrenFlatOperations = ({
  viewId,
  flatApplication,
  viewGroupOperations,
  fields,
  filterGroups,
  filters,
  sorts,
  viewGroups,
  ...flatEntityMaps
}: BuildCompleteViewChildrenFlatOperationsArgs): CompleteViewChildrenFlatOperations => {
  if (isDefined(filterGroups) && !isDefined(filters)) {
    throw new ViewException(
      t`filterGroups must be sent with the filters they contain`,
      ViewExceptionCode.INVALID_VIEW_DATA,
    );
  }

  const emptyViewGroupOperations: FlatEntityToCreateDeleteUpdate<'viewGroup'> =
    { flatEntityToCreate: [], flatEntityToUpdate: [], flatEntityToDelete: [] };

  return {
    ...(isDefined(fields) && {
      viewField: buildViewFieldOperations({
        viewId,
        flatApplication,
        fields,
        ...flatEntityMaps,
      }),
    }),
    ...(isDefined(filters) &&
      buildViewFilterAndFilterGroupOperations({
        viewId,
        flatApplication,
        filters,
        filterGroups: filterGroups ?? [],
        ...flatEntityMaps,
      })),
    ...(isDefined(sorts) && {
      viewSort: buildViewSortOperations({
        viewId,
        flatApplication,
        sorts,
        ...flatEntityMaps,
      }),
    }),
    ...(isDefined(viewGroups)
      ? {
          viewGroup: buildViewGroupOperations({
            viewId,
            viewGroups,
            viewGroupOperations:
              viewGroupOperations ?? emptyViewGroupOperations,
            ...flatEntityMaps,
          }),
        }
      : isDefined(viewGroupOperations) && { viewGroup: viewGroupOperations }),
  };
};
