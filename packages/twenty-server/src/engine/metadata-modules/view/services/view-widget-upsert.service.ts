import { Injectable } from '@nestjs/common';

import { t } from '@lingui/core/macro';
import {
  FieldMetadataType,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  ViewSortDirection,
} from 'twenty-shared/types';
import {
  isDefined,
  isNonEmptyArray,
  isRecordTableWidgetViewType,
} from 'twenty-shared/utils';
import { v4, v7 } from 'uuid';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { resolveEntityRelationUniversalIdentifiers } from 'src/engine/metadata-modules/flat-entity/utils/resolve-entity-relation-universal-identifiers.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { DEFAULT_VIEW_FIELD_SIZE } from 'src/engine/metadata-modules/flat-view-field/constants/default-view-field-size.constant';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { fromViewFieldOverridesToUniversalOverrides } from 'src/engine/metadata-modules/flat-view-field/utils/from-view-field-overrides-to-universal-overrides.util';
import { type FlatViewFilterGroupMaps } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group-maps.type';
import { type FlatViewFilterGroup } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group.type';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { getDefaultViewFilterOperand } from 'src/engine/metadata-modules/flat-view-filter/utils/get-default-view-filter-operand.util';
import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { type FlatViewMaps } from 'src/engine/metadata-modules/flat-view/types/flat-view-maps.type';
import { filterFlatViewFiltersInGroups } from 'src/engine/metadata-modules/flat-view-filter/utils/filter-flat-view-filters-in-groups.util';
import { isSameViewChild } from 'src/engine/metadata-modules/flat-view/utils/is-same-view-child.util';
import { fromUpdateViewInputToFlatViewToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view/utils/from-update-view-input-to-flat-view-to-update-or-throw.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { isCallerOverridingEntity } from 'src/engine/metadata-modules/overrides/utils/is-caller-overriding-entity.util';
import { sanitizeOverridableEntityInput } from 'src/engine/metadata-modules/overrides/utils/sanitize-overridable-entity-input.util';
import { type UpsertViewWidgetViewFieldInput } from 'src/engine/metadata-modules/view/dtos/inputs/upsert-view-widget-view-field.input';
import { type UpsertViewWidgetViewFilterGroupInput } from 'src/engine/metadata-modules/view/dtos/inputs/upsert-view-widget-view-filter-group.input';
import { type UpsertViewWidgetViewFilterInput } from 'src/engine/metadata-modules/view/dtos/inputs/upsert-view-widget-view-filter.input';
import { type UpsertViewWidgetViewSortInput } from 'src/engine/metadata-modules/view/dtos/inputs/upsert-view-widget-view-sort.input';
import { type UpsertViewWidgetInput } from 'src/engine/metadata-modules/view/dtos/inputs/upsert-view-widget.input';
import { ViewEntity } from 'src/engine/metadata-modules/view/entities/view.entity';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { sortViewFilterGroupInputsParentsFirst } from 'src/engine/metadata-modules/view/utils/sort-view-filter-group-inputs-parents-first.util';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { mergeUpdateInExistingRecord } from 'src/utils/merge-update-in-existing-record.util';
import { splitEntitiesByRemovalStrategy } from 'src/engine/metadata-modules/flat-entity/utils/split-entities-by-removal-strategy.util';
import { isSameCanonicalViewField } from 'src/engine/metadata-modules/flat-view-field/utils/is-same-canonical-view-field.util';
import { FLAT_VIEW_FILTER_EDITABLE_PROPERTIES } from 'src/engine/metadata-modules/flat-view-filter/constants/flat-view-filter-editable-properties.constant';
import { FLAT_VIEW_FILTER_GROUP_EDITABLE_PROPERTIES } from 'src/engine/metadata-modules/flat-view-filter-group/constants/flat-view-filter-group-editable-properties.constant';
import { isSameViewSort } from 'src/engine/metadata-modules/flat-view-sort/utils/is-same-view-sort.util';
import { applyUpdateToOverridableFlatEntity } from 'src/engine/metadata-modules/overrides/utils/apply-update-to-overridable-flat-entity.util';
import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';
import { replaceFlatEntities } from 'src/engine/metadata-modules/overrides/utils/replace-flat-entities.util';
import { reuseRemovedFlatEntities } from 'src/engine/metadata-modules/overrides/utils/reuse-removed-flat-entities.util';
import { pickChangedProperties } from 'src/utils/pick-changed-properties.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';

const EMPTY_FIELD_OPS = {
  fieldsToCreate: [] as FlatViewField[],
  fieldsToUpdate: [] as FlatViewField[],
};

const EMPTY_FILTER_GROUP_OPS = {
  filterGroupsToCreate: [] as FlatViewFilterGroup[],
  filterGroupsToUpdate: [] as FlatViewFilterGroup[],
  filterGroupsToRemove: [] as FlatViewFilterGroup[],
};

const EMPTY_FILTER_OPS = {
  filtersToCreate: [] as FlatViewFilter[],
  filtersToUpdate: [] as FlatViewFilter[],
  filtersToRemove: [] as FlatViewFilter[],
};

const EMPTY_SORT_OPS = {
  sortsToCreate: [] as FlatViewSort[],
  sortsToUpdate: [] as FlatViewSort[],
  sortsToRemove: [] as FlatViewSort[],
};

@Injectable()
export class ViewWidgetUpsertService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly applicationService: ApplicationService,
    @InjectWorkspaceScopedRepository(ViewEntity)
    private readonly viewRepository: WorkspaceScopedRepository<ViewEntity>,
    private readonly metadataVisibilityService: MetadataVisibilityService,
  ) {}

  async upsertViewWidget({
    input,
    workspaceId,
  }: {
    input: UpsertViewWidgetInput;
    workspaceId: string;
  }): Promise<ViewEntity> {
    const { widgetId } = input;

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const {
      flatPageLayoutWidgetMaps,
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
      flatViewFieldMaps,
      flatViewFilterMaps,
      flatViewFilterGroupMaps,
      flatViewSortMaps,
      flatViewMaps,
      flatViewGroupMaps,
    } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatPageLayoutWidgetMaps',
            'flatFieldMetadataMaps',
            'flatFieldMetadataOptionMaps',
            'flatViewFieldMaps',
            'flatViewFilterMaps',
            'flatViewFilterGroupMaps',
            'flatViewSortMaps',
            'flatViewMaps',
            'flatViewGroupMaps',
          ],
        },
      );
    const visibleFlatViewById =
      await this.metadataVisibilityService.findVisibleFlatViewById(workspaceId);

    const widget = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: widgetId,
      flatEntityMaps: flatPageLayoutWidgetMaps,
    });

    if (!isDefined(widget)) {
      throw new ViewException(
        t`Record table widget not found`,
        ViewExceptionCode.VIEW_WIDGET_NOT_FOUND,
      );
    }

    const isRecordTableWidget = isFlatPageLayoutWidgetConfigurationOfType(
      widget,
      WidgetConfigurationType.RECORD_TABLE,
    );

    const isFieldTableWidget =
      isFlatPageLayoutWidgetConfigurationOfType(
        widget,
        WidgetConfigurationType.FIELD,
      ) && widget.configuration.fieldDisplayMode === FieldDisplayMode.TABLE;

    if (!isRecordTableWidget && !isFieldTableWidget) {
      throw new ViewException(
        t`Record table widget not found`,
        ViewExceptionCode.VIEW_WIDGET_NOT_FOUND,
      );
    }

    const viewId =
      'viewId' in widget.configuration
        ? widget.configuration.viewId
        : undefined;

    if (!isDefined(viewId)) {
      throw new ViewException(
        t`Record table widget has no associated view`,
        ViewExceptionCode.VIEW_WIDGET_NOT_FOUND,
      );
    }

    const flatView = visibleFlatViewById.get(viewId);

    if (!isDefined(flatView)) {
      throw new ViewException(
        t`View not found for widget`,
        ViewExceptionCode.VIEW_NOT_FOUND,
      );
    }

    const upsertContext = {
      viewId,
      workspaceId,
      applicationId: workspaceCustomFlatApplication.id,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      now: new Date().toISOString(),
    };

    if (isDefined(input.view)) {
      if (
        isDefined(input.view.type) &&
        !isRecordTableWidgetViewType(input.view.type)
      ) {
        throw new ViewException(
          t`Widget views must use a widget view type`,
          ViewExceptionCode.INVALID_VIEW_DATA,
        );
      }

      const groupByFieldMetadataId = input.view.mainGroupByFieldMetadataId;

      if (
        isDefined(groupByFieldMetadataId) &&
        groupByFieldMetadataId !==
          resolveEffectiveFlatEntityProperty({
            metadataName: 'view',
            flatEntity: flatView,
            property: 'mainGroupByFieldMetadataId',
          })
      ) {
        const groupByField = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: groupByFieldMetadataId,
          flatEntityMaps: flatFieldMetadataMaps,
        });

        if (
          isDefined(groupByField) &&
          groupByField.type !== FieldMetadataType.SELECT
        ) {
          throw new ViewException(
            t`Widget group by field must be a select field`,
            ViewExceptionCode.INVALID_VIEW_DATA,
          );
        }
      }
    }

    if (
      !isDefined(input.viewFields) &&
      !isDefined(input.viewFilterGroups) &&
      !isDefined(input.viewFilters) &&
      !isDefined(input.viewSorts) &&
      !isDefined(input.view)
    ) {
      const view = await this.viewRepository.findOne(
        upsertContext.workspaceId,
        { where: { id: upsertContext.viewId } },
      );

      if (!isDefined(view)) {
        throw new ViewException(
          t`View not found`,
          ViewExceptionCode.VIEW_NOT_FOUND,
        );
      }

      return view;
    }

    const existingViewFields = Object.values(
      flatViewFieldMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        (field) =>
          resolveEffectiveFlatEntityProperty({
            metadataName: 'viewField',
            flatEntity: field,
            property: 'isActive',
          }) && field.viewId === viewId,
      );

    const existingViewFilters = Object.values(
      flatViewFilterMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        (filter) =>
          filter.viewId === viewId &&
          isFlatEntityActive({
            metadataName: 'viewFilter',
            flatEntity: filter,
          }),
      );

    const existingViewFilterGroups = Object.values(
      flatViewFilterGroupMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        (group) =>
          group.viewId === viewId &&
          isFlatEntityActive({
            metadataName: 'viewFilterGroup',
            flatEntity: group,
          }),
      );

    const viewSorts = Object.values(flatViewSortMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter((sort) => sort.viewId === viewId);
    const existingViewSorts = viewSorts.filter((sort) =>
      isFlatEntityActive({ metadataName: 'viewSort', flatEntity: sort }),
    );
    const removedViewSorts = viewSorts.filter(
      (sort) => !existingViewSorts.includes(sort),
    );

    const viewFieldOperations = isDefined(input.viewFields)
      ? this.computeViewFieldOperations({
          inputFields: input.viewFields,
          existingViewFields,
          ...upsertContext,
          flatFieldMetadataMaps,
          flatViewMaps,
        })
      : EMPTY_FIELD_OPS;

    const viewFilterGroupOperations = isDefined(input.viewFilterGroups)
      ? this.computeViewFilterGroupOperations({
          inputFilterGroups: input.viewFilterGroups,
          existingViewFilterGroups,
          ...upsertContext,
          flatViewMaps,
          flatViewFilterGroupMaps,
        })
      : {
          ...EMPTY_FILTER_GROUP_OPS,
          optimisticFlatViewFilterGroupMaps: flatViewFilterGroupMaps,
        };

    const viewFilterOperations = isDefined(input.viewFilters)
      ? this.computeViewFilterOperations({
          inputFilters: input.viewFilters,
          existingViewFilters,
          ...upsertContext,
          flatFieldMetadataMaps,
          flatViewMaps,
          flatViewFilterGroupMaps:
            viewFilterGroupOperations.optimisticFlatViewFilterGroupMaps,
          removedViewFilterGroupIds: new Set(
            viewFilterGroupOperations.filterGroupsToRemove.map(
              (filterGroup) => filterGroup.id,
            ),
          ),
        })
      : EMPTY_FILTER_OPS;

    const viewSortOperations = isDefined(input.viewSorts)
      ? this.computeViewSortOperations({
          inputSorts: input.viewSorts,
          existingViewSorts,
          removedViewSorts,
          ...upsertContext,
          flatFieldMetadataMaps,
          flatViewMaps,
        })
      : EMPTY_SORT_OPS;

    const viewUpdateOperations = isDefined(input.view)
      ? fromUpdateViewInputToFlatViewToUpdateOrThrow({
          updateViewInput: {
            id: viewId,
            ...input.view,
          },
          flatViewMaps,
          flatViewGroupMaps,
          flatFieldMetadataMaps,
          flatFieldMetadataOptionMaps,
          callerApplicationUniversalIdentifier:
            upsertContext.applicationUniversalIdentifier,
          workspaceCustomApplicationUniversalIdentifier:
            upsertContext.applicationUniversalIdentifier,
        })
      : undefined;

    const removedViewFilterGroupIds = new Set(
      viewFilterGroupOperations.filterGroupsToRemove.map(({ id }) => id),
    );
    const viewFiltersInRemovedGroups = isDefined(input.viewFilters)
      ? []
      : filterFlatViewFiltersInGroups({
          flatViewFilters: existingViewFilters,
          viewFilterGroupIds: removedViewFilterGroupIds,
        });

    const removalContext = {
      workspaceCustomApplicationUniversalIdentifier:
        upsertContext.applicationUniversalIdentifier,
      now: upsertContext.now,
    };
    const viewFilterGroupRemoval = splitEntitiesByRemovalStrategy({
      metadataName: 'viewFilterGroup',
      entitiesToRemove: viewFilterGroupOperations.filterGroupsToRemove,
      ...removalContext,
    });
    const viewFilterRemoval = splitEntitiesByRemovalStrategy({
      metadataName: 'viewFilter',
      entitiesToRemove: [
        ...viewFilterOperations.filtersToRemove,
        ...viewFiltersInRemovedGroups,
      ],
      ...removalContext,
    });

    const reusedViewFields = reuseRemovedFlatEntities({
      metadataName: 'viewField',
      flatEntitiesToCreate: viewFieldOperations.fieldsToCreate,
      flatEntityMaps: flatViewFieldMaps,
      isSameElement: isSameCanonicalViewField,
      workspaceCustomApplicationUniversalIdentifier:
        upsertContext.applicationUniversalIdentifier,
    });
    const reusedViewFilterGroups = reuseRemovedFlatEntities({
      metadataName: 'viewFilterGroup',
      flatEntitiesToCreate: viewFilterGroupOperations.filterGroupsToCreate,
      flatEntityMaps: flatViewFilterGroupMaps,
      isSameElement: isSameViewChild,
      workspaceCustomApplicationUniversalIdentifier:
        upsertContext.applicationUniversalIdentifier,
    });
    const reusedViewFilters = reuseRemovedFlatEntities({
      metadataName: 'viewFilter',
      flatEntitiesToCreate: viewFilterOperations.filtersToCreate,
      flatEntityMaps: flatViewFilterMaps,
      isSameElement: isSameViewChild,
      workspaceCustomApplicationUniversalIdentifier:
        upsertContext.applicationUniversalIdentifier,
    });
    const viewSortReplacement = replaceFlatEntities({
      metadataName: 'viewSort',
      flatEntitiesToRemove: viewSortOperations.sortsToRemove,
      flatEntitiesToCreate: viewSortOperations.sortsToCreate,
      flatEntityMaps: flatViewSortMaps,
      isSameElement: isSameViewSort,
      workspaceCustomApplicationUniversalIdentifier:
        upsertContext.applicationUniversalIdentifier,
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            view: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: isDefined(viewUpdateOperations)
                ? [viewUpdateOperations.flatViewToUpdate]
                : [],
            },
            viewGroup: {
              flatEntityToCreate: isDefined(viewUpdateOperations)
                ? viewUpdateOperations.flatViewGroupsToCreate
                : [],
              flatEntityToDelete: isDefined(viewUpdateOperations)
                ? viewUpdateOperations.flatViewGroupsToDelete
                : [],
              flatEntityToUpdate:
                viewUpdateOperations?.flatViewGroupsToUpdate ?? [],
            },
            viewField: {
              flatEntityToCreate: reusedViewFields.flatEntitiesToCreate,
              flatEntityToDelete: [],
              flatEntityToUpdate: [
                ...viewFieldOperations.fieldsToUpdate,
                ...reusedViewFields.flatEntitiesToReactivate,
              ],
            },
            viewFilterGroup: {
              flatEntityToCreate: reusedViewFilterGroups.flatEntitiesToCreate,
              flatEntityToDelete: viewFilterGroupRemoval.toHardDelete,
              flatEntityToUpdate: [
                ...viewFilterGroupOperations.filterGroupsToUpdate,
                ...reusedViewFilterGroups.flatEntitiesToReactivate,
                ...viewFilterGroupRemoval.toDeactivate,
              ],
            },
            viewFilter: {
              flatEntityToCreate: reusedViewFilters.flatEntitiesToCreate,
              flatEntityToDelete: viewFilterRemoval.toHardDelete,
              flatEntityToUpdate: [
                ...viewFilterOperations.filtersToUpdate,
                ...reusedViewFilters.flatEntitiesToReactivate,
                ...viewFilterRemoval.toDeactivate,
              ],
            },
            viewSort: {
              flatEntityToCreate: viewSortReplacement.flatEntityToCreate,
              flatEntityToDelete: viewSortReplacement.flatEntityToDelete,
              flatEntityToUpdate: [
                ...viewSortOperations.sortsToUpdate,
                ...viewSortReplacement.flatEntityToUpdate,
              ],
            },
          },
          workspaceId: upsertContext.workspaceId,
          isSystemBuild: false,
          authContext: workspaceAuthContextStorage.getStore(),
          applicationUniversalIdentifier:
            upsertContext.applicationUniversalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while upserting view widget',
      );
    }

    const view = await this.viewRepository.findOne(upsertContext.workspaceId, {
      where: { id: upsertContext.viewId },
    });

    if (!isDefined(view)) {
      throw new ViewException(
        t`View not found after upsert`,
        ViewExceptionCode.VIEW_NOT_FOUND,
      );
    }

    return view;
  }

  private computeViewFieldOperations({
    inputFields,
    existingViewFields,
    viewId,
    workspaceId,
    applicationId,
    applicationUniversalIdentifier,
    now,
    flatFieldMetadataMaps,
    flatViewMaps,
  }: {
    inputFields: UpsertViewWidgetViewFieldInput[];
    existingViewFields: FlatViewField[];
    viewId: string;
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
    now: string;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
    flatViewMaps: FlatViewMaps;
  }): {
    fieldsToCreate: FlatViewField[];
    fieldsToUpdate: FlatViewField[];
  } {
    const fieldsToCreate: FlatViewField[] = [];
    const fieldsToUpdate: FlatViewField[] = [];

    for (const inputField of inputFields) {
      const existingFieldByViewFieldId = isDefined(inputField.viewFieldId)
        ? existingViewFields.find((f) => f.id === inputField.viewFieldId)
        : undefined;

      const existingFieldByFieldMetadataId = isDefined(
        inputField.fieldMetadataId,
      )
        ? existingViewFields.find(
            (f) =>
              f.isCanonical && f.fieldMetadataId === inputField.fieldMetadataId,
          )
        : undefined;

      const existingField =
        existingFieldByViewFieldId ?? existingFieldByFieldMetadataId;

      if (isDefined(existingField)) {
        const effectiveExistingField = resolveEffectiveFlatEntity({
          metadataName: 'viewField',
          flatEntity: existingField,
        });

        const hasChanged =
          effectiveExistingField.isVisible !== inputField.isVisible ||
          effectiveExistingField.position !== inputField.position ||
          (isDefined(inputField.size) &&
            effectiveExistingField.size !== inputField.size) ||
          (inputField.aggregateOperation !== undefined &&
            effectiveExistingField.aggregateOperation !==
              inputField.aggregateOperation);

        if (!hasChanged) {
          continue;
        }

        const shouldOverride = isCallerOverridingEntity({
          callerApplicationUniversalIdentifier: applicationUniversalIdentifier,
          entityApplicationUniversalIdentifier:
            existingField.applicationUniversalIdentifier,
          workspaceCustomApplicationUniversalIdentifier:
            applicationUniversalIdentifier,
          isSystemSideEffect: existingField.isSystemSideEffect,
        });

        const { overrides, updatedEditableProperties: sanitizedFieldProps } =
          sanitizeOverridableEntityInput({
            metadataName: 'viewField',
            existingFlatEntity: existingField,
            updatedEditableProperties: {
              isVisible: inputField.isVisible,
              position: inputField.position,
              ...(isDefined(inputField.size) ? { size: inputField.size } : {}),
              ...(inputField.aggregateOperation !== undefined
                ? { aggregateOperation: inputField.aggregateOperation }
                : {}),
            },
            shouldOverride,
            callerApplicationUniversalIdentifier:
              applicationUniversalIdentifier,
            workspaceCustomApplicationUniversalIdentifier:
              applicationUniversalIdentifier,
          });

        const updatedField: FlatViewField = {
          ...existingField,
          ...sanitizedFieldProps,
          overrides,
          updatedAt: now,
        };

        if (isDefined(overrides)) {
          updatedField.universalOverrides =
            fromViewFieldOverridesToUniversalOverrides({
              overrides,
              viewFieldGroupUniversalIdentifierById: {},
            });
        } else {
          updatedField.universalOverrides = null;
        }

        fieldsToUpdate.push(updatedField);
        continue;
      }

      if (!isDefined(inputField.fieldMetadataId)) {
        continue;
      }

      const fieldMetadata = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: inputField.fieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      });

      if (!isDefined(fieldMetadata)) {
        continue;
      }

      const { fieldMetadataUniversalIdentifier, viewUniversalIdentifier } =
        resolveEntityRelationUniversalIdentifiers({
          metadataName: 'viewField',
          foreignKeyValues: {
            fieldMetadataId: inputField.fieldMetadataId,
            viewId,
          },
          flatEntityMaps: {
            flatFieldMetadataMaps,
            flatViewMaps,
          },
        });

      fieldsToCreate.push({
        id: v7(),
        workspaceId,
        applicationId,
        universalIdentifier: v4(),
        applicationUniversalIdentifier,
        fieldMetadataId: inputField.fieldMetadataId,
        fieldMetadataUniversalIdentifier,
        viewId,
        viewUniversalIdentifier,
        viewFieldGroupId: null,
        viewFieldGroupUniversalIdentifier: null,
        isVisible: inputField.isVisible,
        size: inputField.size ?? DEFAULT_VIEW_FIELD_SIZE,
        position: inputField.position,
        aggregateOperation: inputField.aggregateOperation ?? null,
        relationTargetFieldMetadataId: null,
        relationScope: null,
        relationTargetFieldMetadataUniversalIdentifier: null,
        universalRelationScope: null,
        label: null,
        conditionalAvailability: null,
        overrides: null,
        universalOverrides: null,
        isActive: true,
        isSystemSideEffect: false,
        isCanonical: true,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      });
    }

    return { fieldsToCreate, fieldsToUpdate };
  }

  private computeViewFilterGroupOperations({
    inputFilterGroups,
    existingViewFilterGroups,
    viewId,
    workspaceId,
    applicationId,
    applicationUniversalIdentifier,
    now,
    flatViewMaps,
    flatViewFilterGroupMaps,
  }: {
    inputFilterGroups: UpsertViewWidgetViewFilterGroupInput[];
    existingViewFilterGroups: FlatViewFilterGroup[];
    viewId: string;
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
    now: string;
    flatViewMaps: FlatViewMaps;
    flatViewFilterGroupMaps: FlatViewFilterGroupMaps;
  }): {
    filterGroupsToCreate: FlatViewFilterGroup[];
    filterGroupsToUpdate: FlatViewFilterGroup[];
    filterGroupsToRemove: FlatViewFilterGroup[];
    optimisticFlatViewFilterGroupMaps: FlatViewFilterGroupMaps;
  } {
    const filterGroupsToCreate: FlatViewFilterGroup[] = [];
    const filterGroupsToUpdate: FlatViewFilterGroup[] = [];
    const inputFilterGroupIds = new Set(
      inputFilterGroups.map((g) => g.id).filter(isDefined),
    );
    const filterGroupsToRemove = existingViewFilterGroups.filter(
      (g) => !inputFilterGroupIds.has(g.id),
    );
    const removedFilterGroupIds = new Set(
      filterGroupsToRemove.map((g) => g.id),
    );

    let optimisticFlatViewFilterGroupMaps = flatViewFilterGroupMaps;

    for (const inputGroup of sortViewFilterGroupInputsParentsFirst(
      inputFilterGroups,
    )) {
      const existingGroup = isDefined(inputGroup.id)
        ? existingViewFilterGroups.find((g) => g.id === inputGroup.id)
        : undefined;

      if (!isDefined(existingGroup)) {
        const filterGroupId = inputGroup.id ?? v7();

        const {
          viewUniversalIdentifier,
          parentViewFilterGroupUniversalIdentifier,
        } = resolveEntityRelationUniversalIdentifiers({
          metadataName: 'viewFilterGroup',
          foreignKeyValues: {
            viewId,
            parentViewFilterGroupId: inputGroup.parentViewFilterGroupId,
          },
          flatEntityMaps: {
            flatViewMaps,
            flatViewFilterGroupMaps: optimisticFlatViewFilterGroupMaps,
          },
        });

        const filterGroupToCreate: FlatViewFilterGroup = {
          id: filterGroupId,
          workspaceId,
          applicationId,
          universalIdentifier: filterGroupId,
          applicationUniversalIdentifier,
          viewId,
          viewUniversalIdentifier,
          logicalOperator:
            inputGroup.logicalOperator ?? ViewFilterGroupLogicalOperator.AND,
          parentViewFilterGroupId: inputGroup.parentViewFilterGroupId ?? null,
          parentViewFilterGroupUniversalIdentifier,
          positionInViewFilterGroup:
            inputGroup.positionInViewFilterGroup ?? null,
          viewFilterIds: [],
          viewFilterUniversalIdentifiers: [],
          childViewFilterGroupIds: [],
          childViewFilterGroupUniversalIdentifiers: [],
          isActive: true,
          overrides: null,
          universalOverrides: null,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        };

        filterGroupsToCreate.push(filterGroupToCreate);

        const isRemovedFilterGroup = isDefined(
          flatViewFilterGroupMaps.universalIdentifierById[filterGroupId],
        );

        if (!isRemovedFilterGroup) {
          optimisticFlatViewFilterGroupMaps =
            addFlatEntityToFlatEntityMapsOrThrow({
              flatEntity: filterGroupToCreate,
              flatEntityMaps: optimisticFlatViewFilterGroupMaps,
            });
        }
      } else {
        const effectiveGroup = resolveEffectiveFlatEntity({
          metadataName: 'viewFilterGroup',
          flatEntity: existingGroup,
        });
        const groupUpdate = mergeUpdateInExistingRecord({
          existing: effectiveGroup,
          properties: [...FLAT_VIEW_FILTER_GROUP_EDITABLE_PROPERTIES],
          update: {
            ...inputGroup,
            logicalOperator:
              inputGroup.logicalOperator ?? effectiveGroup.logicalOperator,
          },
        });

        // Removing the parent would cascade-delete this group although the input keeps it
        if (
          isDefined(groupUpdate.parentViewFilterGroupId) &&
          removedFilterGroupIds.has(groupUpdate.parentViewFilterGroupId)
        ) {
          throw new ViewException(
            t`A view filter group cannot stay under a parent group that is being removed`,
            ViewExceptionCode.INVALID_VIEW_DATA,
          );
        }

        const changedProperties = pickChangedProperties({
          existing: effectiveGroup,
          updated: groupUpdate,
          properties: FLAT_VIEW_FILTER_GROUP_EDITABLE_PROPERTIES,
        });

        if (isNonEmptyArray(Object.keys(changedProperties))) {
          filterGroupsToUpdate.push({
            ...applyUpdateToOverridableFlatEntity({
              metadataName: 'viewFilterGroup',
              flatEntity: existingGroup,
              update: changedProperties,
              callerApplicationUniversalIdentifier:
                applicationUniversalIdentifier,
              workspaceCustomApplicationUniversalIdentifier:
                applicationUniversalIdentifier,
              relatedFlatEntityMaps: {
                flatViewFilterGroupMaps: optimisticFlatViewFilterGroupMaps,
              },
            }),
            updatedAt: now,
          });
        }
      }
    }

    return {
      filterGroupsToCreate,
      filterGroupsToUpdate,
      filterGroupsToRemove,
      optimisticFlatViewFilterGroupMaps,
    };
  }

  private computeViewFilterOperations({
    inputFilters,
    existingViewFilters,
    viewId,
    workspaceId,
    applicationId,
    applicationUniversalIdentifier,
    now,
    flatFieldMetadataMaps,
    flatViewMaps,
    flatViewFilterGroupMaps,
    removedViewFilterGroupIds,
  }: {
    inputFilters: UpsertViewWidgetViewFilterInput[];
    existingViewFilters: FlatViewFilter[];
    viewId: string;
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
    now: string;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
    flatViewMaps: FlatViewMaps;
    flatViewFilterGroupMaps: FlatViewFilterGroupMaps;
    removedViewFilterGroupIds: Set<string>;
  }): {
    filtersToCreate: FlatViewFilter[];
    filtersToUpdate: FlatViewFilter[];
    filtersToRemove: FlatViewFilter[];
  } {
    const filtersToCreate: FlatViewFilter[] = [];
    const filtersToUpdate: FlatViewFilter[] = [];
    const inputFilterIds = new Set(
      inputFilters.map((f) => f.id).filter(isDefined),
    );

    for (const inputFilter of inputFilters) {
      const existingFilter = isDefined(inputFilter.id)
        ? existingViewFilters.find((f) => f.id === inputFilter.id)
        : undefined;

      if (!isDefined(existingFilter)) {
        const filterId = inputFilter.id ?? v7();

        const {
          fieldMetadataUniversalIdentifier,
          viewUniversalIdentifier,
          viewFilterGroupUniversalIdentifier,
          relationTargetFieldMetadataUniversalIdentifier,
        } = resolveEntityRelationUniversalIdentifiers({
          metadataName: 'viewFilter',
          foreignKeyValues: {
            fieldMetadataId: inputFilter.fieldMetadataId,
            viewId,
            viewFilterGroupId: inputFilter.viewFilterGroupId,
            relationTargetFieldMetadataId:
              inputFilter.relationTargetFieldMetadataId,
          },
          flatEntityMaps: {
            flatFieldMetadataMaps,
            flatViewMaps,
            flatViewFilterGroupMaps,
          },
        });
        const referencedFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: inputFilter.fieldMetadataId,
          flatEntityMaps: flatFieldMetadataMaps,
        });
        const relationTargetFieldMetadata = isDefined(
          inputFilter.relationTargetFieldMetadataId,
        )
          ? findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: inputFilter.relationTargetFieldMetadataId,
              flatEntityMaps: flatFieldMetadataMaps,
            })
          : undefined;
        const operand =
          inputFilter.operand ??
          (isDefined(referencedFieldMetadata)
            ? getDefaultViewFilterOperand({
                fieldType: referencedFieldMetadata.type,
                subFieldName: inputFilter.subFieldName,
                relationTargetFieldType: relationTargetFieldMetadata?.type,
              })
            : undefined) ??
          ViewFilterOperand.CONTAINS;

        filtersToCreate.push({
          id: filterId,
          workspaceId,
          applicationId,
          universalIdentifier: v4(),
          applicationUniversalIdentifier,
          fieldMetadataId: inputFilter.fieldMetadataId,
          fieldMetadataUniversalIdentifier,
          viewId,
          viewUniversalIdentifier,
          operand,
          value: inputFilter.value,
          viewFilterGroupId: inputFilter.viewFilterGroupId ?? null,
          viewFilterGroupUniversalIdentifier,
          positionInViewFilterGroup:
            inputFilter.positionInViewFilterGroup ?? null,
          subFieldName: inputFilter.subFieldName ?? null,
          relationTargetFieldMetadataId:
            inputFilter.relationTargetFieldMetadataId ?? null,
          relationTargetFieldMetadataUniversalIdentifier,
          isActive: true,
          overrides: null,
          universalOverrides: null,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        });
      } else {
        const effectiveFilter = resolveEffectiveFlatEntity({
          metadataName: 'viewFilter',
          flatEntity: existingFilter,
        });
        const updatedFilter = mergeUpdateInExistingRecord({
          existing: effectiveFilter,
          properties: [...FLAT_VIEW_FILTER_EDITABLE_PROPERTIES],
          update: {
            ...inputFilter,
            operand: inputFilter.operand ?? effectiveFilter.operand,
          },
        });

        // Removing the group would cascade-delete this filter although the input keeps it
        if (
          isDefined(updatedFilter.viewFilterGroupId) &&
          removedViewFilterGroupIds.has(updatedFilter.viewFilterGroupId)
        ) {
          throw new ViewException(
            t`A view filter cannot stay in a view filter group that is being removed`,
            ViewExceptionCode.INVALID_VIEW_DATA,
          );
        }

        const changedProperties = pickChangedProperties({
          existing: effectiveFilter,
          updated: updatedFilter,
          properties: FLAT_VIEW_FILTER_EDITABLE_PROPERTIES,
        });

        if (isNonEmptyArray(Object.keys(changedProperties))) {
          filtersToUpdate.push({
            ...applyUpdateToOverridableFlatEntity({
              metadataName: 'viewFilter',
              flatEntity: existingFilter,
              update: changedProperties,
              callerApplicationUniversalIdentifier:
                applicationUniversalIdentifier,
              workspaceCustomApplicationUniversalIdentifier:
                applicationUniversalIdentifier,
              relatedFlatEntityMaps: {
                flatFieldMetadataMaps,
                flatViewFilterGroupMaps,
              },
            }),
            updatedAt: now,
          });
        }
      }
    }

    const filtersToRemove = existingViewFilters.filter(
      (f) => !inputFilterIds.has(f.id),
    );

    return { filtersToCreate, filtersToUpdate, filtersToRemove };
  }

  private computeViewSortOperations({
    inputSorts,
    existingViewSorts,
    removedViewSorts,
    viewId,
    workspaceId,
    applicationId,
    applicationUniversalIdentifier,
    now,
    flatFieldMetadataMaps,
    flatViewMaps,
  }: {
    inputSorts: UpsertViewWidgetViewSortInput[];
    existingViewSorts: FlatViewSort[];
    removedViewSorts: FlatViewSort[];
    viewId: string;
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
    now: string;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
    flatViewMaps: FlatViewMaps;
  }): {
    sortsToCreate: FlatViewSort[];
    sortsToUpdate: FlatViewSort[];
    sortsToRemove: FlatViewSort[];
  } {
    const sortsToCreate: FlatViewSort[] = [];
    const sortsToUpdate: FlatViewSort[] = [];
    const inputSortIds = new Set(inputSorts.map((s) => s.id).filter(isDefined));

    const replacedSortIds = new Set<string>();

    for (const inputSort of inputSorts) {
      const existingSort = isDefined(inputSort.id)
        ? existingViewSorts.find((s) => s.id === inputSort.id)
        : undefined;
      const isFieldChanged =
        isDefined(existingSort) &&
        existingSort.fieldMetadataId !== inputSort.fieldMetadataId;

      // An application's sort keeps its field, even once removed, so changing to or from it is a replacement
      const isReplacingSort =
        isFieldChanged &&
        (existingSort.applicationUniversalIdentifier !==
          applicationUniversalIdentifier ||
          removedViewSorts.some(
            ({ fieldMetadataId }) =>
              fieldMetadataId === inputSort.fieldMetadataId,
          ));

      if (isReplacingSort) {
        replacedSortIds.add(existingSort.id);
      }

      if (!isDefined(existingSort) || isReplacingSort) {
        const isInputIdTaken =
          isReplacingSort ||
          removedViewSorts.some(({ id }) => id === inputSort.id);
        const sortId = isInputIdTaken ? v7() : (inputSort.id ?? v7());

        const { fieldMetadataUniversalIdentifier, viewUniversalIdentifier } =
          resolveEntityRelationUniversalIdentifiers({
            metadataName: 'viewSort',
            foreignKeyValues: {
              fieldMetadataId: inputSort.fieldMetadataId,
              viewId,
            },
            flatEntityMaps: {
              flatFieldMetadataMaps,
              flatViewMaps,
            },
          });

        const createdAt = new Date(
          new Date(now).getTime() + sortsToCreate.length,
        ).toISOString();

        sortsToCreate.push({
          id: sortId,
          workspaceId,
          applicationId,
          universalIdentifier: v4(),
          applicationUniversalIdentifier,
          fieldMetadataId: inputSort.fieldMetadataId,
          fieldMetadataUniversalIdentifier,
          viewId,
          viewUniversalIdentifier,
          direction: inputSort.direction ?? ViewSortDirection.ASC,
          relationTargetFieldMetadataId: null,
          relationTargetFieldMetadataUniversalIdentifier: null,
          isActive: true,
          overrides: null,
          universalOverrides: null,
          createdAt,
          updatedAt: createdAt,
          deletedAt: null,
        });
      } else {
        const effectiveSort = resolveEffectiveFlatEntity({
          metadataName: 'viewSort',
          flatEntity: existingSort,
        });
        const direction = inputSort.direction ?? effectiveSort.direction;

        if (!isFieldChanged && effectiveSort.direction === direction) {
          continue;
        }

        sortsToUpdate.push({
          ...applyUpdateToOverridableFlatEntity({
            metadataName: 'viewSort',
            flatEntity: existingSort,
            update: {
              direction,
              ...(isFieldChanged
                ? { fieldMetadataId: inputSort.fieldMetadataId }
                : {}),
            },
            callerApplicationUniversalIdentifier:
              applicationUniversalIdentifier,
            workspaceCustomApplicationUniversalIdentifier:
              applicationUniversalIdentifier,
            relatedFlatEntityMaps: { flatFieldMetadataMaps },
          }),
          updatedAt: now,
        });
      }
    }

    const sortsToRemove = existingViewSorts.filter(
      (s) => !inputSortIds.has(s.id) || replacedSortIds.has(s.id),
    );

    return { sortsToCreate, sortsToUpdate, sortsToRemove };
  }
}
