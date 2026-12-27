import { t } from '@lingui/core/macro';
import { isDefined, isRecordTableWidgetViewType } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { splitEntitiesByRemovalStrategy } from 'src/engine/metadata-modules/flat-entity/utils/split-entities-by-removal-strategy.util';
import { type FlatViewFilterGroup } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group.type';
import { fromCreateViewFilterGroupInputToFlatViewFilterGroupToCreate } from 'src/engine/metadata-modules/flat-view-filter-group/utils/from-create-view-filter-group-input-to-flat-view-filter-group-to-create.util';
import { fromUpdateViewFilterGroupInputToFlatViewFilterGroupToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-filter-group/utils/from-update-view-filter-group-input-to-flat-view-filter-group-to-update-or-throw.util';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { fromCreateViewFilterInputToFlatViewFilterToCreate } from 'src/engine/metadata-modules/flat-view-filter/utils/from-create-view-filter-input-to-flat-view-filter-to-create.util';
import { fromUpdateViewFilterInputToFlatViewFilterToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-filter/utils/from-update-view-filter-input-to-flat-view-filter-to-update-or-throw.util';
import {
  type CompleteViewChildrenFlatOperations,
  type CompleteViewChildrenMaps,
  type CompleteViewFilterGroupSpec,
  type CompleteViewFilterSpec,
} from 'src/engine/metadata-modules/flat-view/types/complete-view-children.type';
import { sortCompleteViewFilterGroupsParentFirstOrThrow } from 'src/engine/metadata-modules/flat-view/utils/sort-complete-view-filter-groups-parent-first-or-throw.util';
import { findViewChildren } from 'src/engine/metadata-modules/flat-view/utils/find-view-children.util';
import { isCurrentRecordScopeFilter } from 'src/engine/metadata-modules/flat-view/utils/is-current-record-scope-filter.util';
import { takeFirstMatch } from 'src/engine/metadata-modules/flat-view/utils/take-first-match.util';
import { withExtraUniversalIdentifiers } from 'src/engine/metadata-modules/flat-view/utils/with-extra-universal-identifiers.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';

export const buildViewFilterAndFilterGroupFlatOperationsOrThrow = ({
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
} & Pick<
  CompleteViewChildrenMaps,
  | 'flatFieldMetadataMaps'
  | 'flatViewMaps'
  | 'flatViewFilterMaps'
  | 'flatViewFilterGroupMaps'
>): Pick<
  CompleteViewChildrenFlatOperations,
  'viewFilter' | 'viewFilterGroup'
> => {
  const now = new Date().toISOString();
  const existingFlatViewFilterGroupById = new Map(
    findViewChildren<FlatViewFilterGroup>({
      metadataName: 'viewFilterGroup',
      flatEntityMaps: flatViewFilterGroupMaps,
      viewId,
    }).map((flatViewFilterGroup) => [
      flatViewFilterGroup.id,
      flatViewFilterGroup,
    ]),
  );

  // New groups get ids up front so their children can reference them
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
  const flatViewFilterGroupMapsWithNewGroups = withExtraUniversalIdentifiers({
    flatEntityMaps: flatViewFilterGroupMaps,
    extraUniversalIdentifierById: newFilterGroupUniversalIdentifierById,
  });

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

  for (const filterGroup of sortCompleteViewFilterGroupsParentFirstOrThrow(
    filterGroups,
  )) {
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
          callerApplicationUniversalIdentifier:
            flatApplication.universalIdentifier,
          workspaceCustomApplicationUniversalIdentifier:
            flatApplication.universalIdentifier,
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

  const removedFilterGroups = splitEntitiesByRemovalStrategy({
    metadataName: 'viewFilterGroup',
    entitiesToRemove: [...existingFlatViewFilterGroupById.values()].filter(
      ({ id }) => !keptFilterGroupIds.has(id),
    ),
    workspaceCustomApplicationUniversalIdentifier:
      flatApplication.universalIdentifier,
    now,
  });

  viewFilterGroup.flatEntityToDelete = removedFilterGroups.toHardDelete;
  viewFilterGroup.flatEntityToUpdate.push(...removedFilterGroups.toDeactivate);

  const flatView = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: viewId,
    flatEntityMaps: flatViewMaps,
  });
  const isWidgetView =
    isDefined(flatView) && isRecordTableWidgetViewType(flatView.type);
  const existingFlatViewFilters = findViewChildren<FlatViewFilter>({
    metadataName: 'viewFilter',
    flatEntityMaps: flatViewFilterMaps,
    viewId,
  });
  const effectiveFlatViewFilters = existingFlatViewFilters.map((flatEntity) =>
    resolveEffectiveFlatEntity({ metadataName: 'viewFilter', flatEntity }),
  );
  // A widget's current-record filter only ever matches itself, so no ordinary filter can overwrite it
  const unmatchedScopeFlatViewFilters = isWidgetView
    ? effectiveFlatViewFilters.filter(isCurrentRecordScopeFilter)
    : [];
  const unmatchedFlatViewFilters = effectiveFlatViewFilters.filter(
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
    const existingFlatViewFilter = takeFirstMatch({
      candidates:
        isWidgetView && isCurrentRecordScopeFilter(filter)
          ? unmatchedScopeFlatViewFilters
          : unmatchedFlatViewFilters,
      isMatch: ({
        fieldMetadataId,
        subFieldName,
        relationTargetFieldMetadataId,
      }) =>
        fieldMetadataId === filter.fieldMetadataId &&
        (subFieldName ?? undefined) === filter.subFieldName &&
        (relationTargetFieldMetadataId ?? undefined) ===
          filter.relationTargetFieldMetadataId,
    });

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
        callerApplicationUniversalIdentifier:
          flatApplication.universalIdentifier,
        workspaceCustomApplicationUniversalIdentifier:
          flatApplication.universalIdentifier,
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
          callerApplicationUniversalIdentifier:
            flatApplication.universalIdentifier,
          workspaceCustomApplicationUniversalIdentifier:
            flatApplication.universalIdentifier,
        }),
      ),
    );

  const unmatchedFlatViewFilterIds = new Set(
    unmatchedFlatViewFilters.map(({ id }) => id),
  );
  const removedFilters = splitEntitiesByRemovalStrategy({
    metadataName: 'viewFilter',
    entitiesToRemove: existingFlatViewFilters.filter(({ id }) =>
      unmatchedFlatViewFilterIds.has(id),
    ),
    workspaceCustomApplicationUniversalIdentifier:
      flatApplication.universalIdentifier,
    now,
  });

  viewFilter.flatEntityToDelete = removedFilters.toHardDelete;
  viewFilter.flatEntityToUpdate.push(...removedFilters.toDeactivate);

  return { viewFilter, viewFilterGroup };
};
