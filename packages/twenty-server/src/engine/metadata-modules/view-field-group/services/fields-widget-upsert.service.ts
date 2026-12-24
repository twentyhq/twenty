import { Injectable } from '@nestjs/common';

import { t } from '@lingui/core/macro';
import {
  fastDeepEqual,
  isDefined,
  isFieldMetadataEligibleForFieldsWidget,
} from 'twenty-shared/utils';
import { v4, v7 } from 'uuid';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { resolveEntityRelationUniversalIdentifiers } from 'src/engine/metadata-modules/flat-entity/utils/resolve-entity-relation-universal-identifiers.util';
import { splitEntitiesByRemovalStrategy } from 'src/engine/metadata-modules/flat-entity/utils/split-entities-by-removal-strategy.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { type FlatViewFieldGroupMaps } from 'src/engine/metadata-modules/flat-view-field-group/types/flat-view-field-group-maps.type';
import { type FlatViewFieldGroup } from 'src/engine/metadata-modules/flat-view-field-group/types/flat-view-field-group.type';
import { DEFAULT_VIEW_FIELD_SIZE } from 'src/engine/metadata-modules/flat-view-field/constants/default-view-field-size.constant';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { fromViewFieldOverridesToUniversalOverrides } from 'src/engine/metadata-modules/flat-view-field/utils/from-view-field-overrides-to-universal-overrides.util';
import { type FlatViewMaps } from 'src/engine/metadata-modules/flat-view/types/flat-view-maps.type';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { isCallerOverridingEntity } from 'src/engine/metadata-modules/overrides/utils/is-caller-overriding-entity.util';
import { sanitizeOverridableEntityInput } from 'src/engine/metadata-modules/overrides/utils/sanitize-overridable-entity-input.util';
import { type UpsertFieldsWidgetFieldInput } from 'src/engine/metadata-modules/view-field-group/dtos/inputs/upsert-fields-widget-field.input';
import { UpsertFieldsWidgetGroupInput } from 'src/engine/metadata-modules/view-field-group/dtos/inputs/upsert-fields-widget-group.input';
import { UpsertFieldsWidgetInput } from 'src/engine/metadata-modules/view-field-group/dtos/inputs/upsert-fields-widget.input';
import {
  ViewFieldGroupException,
  ViewFieldGroupExceptionCode,
} from 'src/engine/metadata-modules/view-field-group/exceptions/view-field-group.exception';
import { ViewEntity } from 'src/engine/metadata-modules/view/entities/view.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { isSameCanonicalViewField } from 'src/engine/metadata-modules/flat-view-field/utils/is-same-canonical-view-field.util';
import { reuseRemovedFlatEntities } from 'src/engine/metadata-modules/overrides/utils/reuse-removed-flat-entities.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';

@Injectable()
export class FieldsWidgetUpsertService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly applicationService: ApplicationService,
    @InjectWorkspaceScopedRepository(ViewEntity)
    private readonly viewRepository: WorkspaceScopedRepository<ViewEntity>,
    private readonly metadataVisibilityService: MetadataVisibilityService,
  ) {}

  async upsertFieldsWidget({
    input,
    workspaceId,
    authContext,
  }: {
    input: UpsertFieldsWidgetInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewEntity> {
    const hasGroups = isDefined(input.groups);
    const hasFields = isDefined(input.fields);

    if (hasGroups === hasFields) {
      throw new ViewFieldGroupException(
        t`Exactly one of "groups" or "fields" must be provided`,
        ViewFieldGroupExceptionCode.INVALID_VIEW_FIELD_GROUP_DATA,
      );
    }

    const { widgetId } = input;

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const {
      flatPageLayoutWidgetMaps,
      flatFieldMetadataMaps,
      flatObjectMetadataMaps,
      flatViewFieldGroupMaps,
      flatViewFieldMaps,
      flatViewMaps,
    } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatPageLayoutWidgetMaps',
            'flatFieldMetadataMaps',
            'flatObjectMetadataMaps',
            'flatViewFieldGroupMaps',
            'flatViewFieldMaps',
            'flatViewMaps',
          ],
        },
      );
    const visibleFlatViewById =
      await this.metadataVisibilityService.findVisibleFlatViewById(workspaceId);

    const widget = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: widgetId,
      flatEntityMaps: flatPageLayoutWidgetMaps,
    });

    if (
      !isDefined(widget) ||
      !isFlatPageLayoutWidgetConfigurationOfType(
        widget,
        WidgetConfigurationType.FIELDS,
      )
    ) {
      throw new ViewFieldGroupException(
        t`Fields widget not found`,
        ViewFieldGroupExceptionCode.FIELDS_WIDGET_NOT_FOUND,
      );
    }

    const viewId = widget.configuration.viewId;

    if (!isDefined(viewId)) {
      throw new ViewFieldGroupException(
        t`Fields widget has no associated view`,
        ViewFieldGroupExceptionCode.VIEW_NOT_FOUND,
      );
    }

    const flatView = visibleFlatViewById.get(viewId);

    if (!isDefined(flatView)) {
      throw new ViewFieldGroupException(
        t`View not found for widget`,
        ViewFieldGroupExceptionCode.VIEW_NOT_FOUND,
      );
    }

    const objectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: flatView.objectMetadataId,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    const labelIdentifierFieldMetadataId =
      objectMetadata?.labelIdentifierFieldMetadataId ?? null;

    const existingGroups = Object.values(
      flatViewFieldGroupMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        (group) =>
          resolveEffectiveFlatEntityProperty({
            metadataName: 'viewFieldGroup',
            flatEntity: group,
            property: 'isActive',
          }) && group.viewId === viewId,
      );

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

    if (hasGroups) {
      await this.upsertFieldsWidgetWithGroups({
        inputGroups: input.groups!,
        existingGroups,
        existingViewFields,
        flatViewFieldMaps,
        viewId,
        workspaceId,
        applicationId: workspaceCustomFlatApplication.id,
        applicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        labelIdentifierFieldMetadataId,
        flatFieldMetadataMaps,
        flatViewMaps,
        flatViewFieldGroupMaps,
        authContext,
      });
    } else {
      await this.upsertFieldsWidgetWithFields({
        inputFields: input.fields!,
        existingGroups,
        existingViewFields,
        flatViewFieldMaps,
        viewId,
        workspaceId,
        applicationId: workspaceCustomFlatApplication.id,
        applicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        labelIdentifierFieldMetadataId,
        flatFieldMetadataMaps,
        flatViewMaps,
        authContext,
      });
    }

    const view = await this.viewRepository.findOne(workspaceId, {
      where: { id: viewId },
    });

    if (!isDefined(view)) {
      throw new ViewFieldGroupException(
        t`View not found after upsert`,
        ViewFieldGroupExceptionCode.VIEW_NOT_FOUND,
      );
    }

    return view;
  }

  private async upsertFieldsWidgetWithGroups({
    inputGroups,
    existingGroups,
    existingViewFields,
    flatViewFieldMaps,
    viewId,
    workspaceId,
    applicationId,
    applicationUniversalIdentifier,
    labelIdentifierFieldMetadataId,
    flatFieldMetadataMaps,
    flatViewMaps,
    flatViewFieldGroupMaps,
    authContext,
  }: {
    inputGroups: UpsertFieldsWidgetGroupInput[];
    existingGroups: FlatViewFieldGroup[];
    existingViewFields: FlatViewField[];
    flatViewFieldMaps: FlatEntityMaps<FlatViewField>;
    viewId: string;
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
    labelIdentifierFieldMetadataId: string | null;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
    flatViewMaps: FlatViewMaps;
    flatViewFieldGroupMaps: FlatViewFieldGroupMaps;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<void> {
    const now = new Date().toISOString();
    const inputGroupIds = new Set(inputGroups.map((g) => g.id));

    const groupsToCreate: FlatViewFieldGroup[] = [];
    const groupsToUpdate: FlatViewFieldGroup[] = [];
    const groupsToDeactivate: FlatViewFieldGroup[] = [];

    for (const inputGroup of inputGroups) {
      const existingGroup = existingGroups.find((g) => g.id === inputGroup.id);

      if (!isDefined(existingGroup)) {
        groupsToCreate.push(
          this.buildGroupToCreate({
            inputGroup,
            viewId,
            workspaceId,
            applicationId,
            applicationUniversalIdentifier,
            now,
            flatViewMaps,
          }),
        );
      } else if (this.hasGroupChanged(existingGroup, inputGroup)) {
        const shouldOverride = isCallerOverridingEntity({
          callerApplicationUniversalIdentifier: applicationUniversalIdentifier,
          entityApplicationUniversalIdentifier:
            existingGroup.applicationUniversalIdentifier,
          workspaceCustomApplicationUniversalIdentifier:
            applicationUniversalIdentifier,
          isSystemSideEffect: false,
        });

        const { overrides, updatedEditableProperties: sanitizedGroupProps } =
          sanitizeOverridableEntityInput({
            metadataName: 'viewFieldGroup',
            existingFlatEntity: existingGroup,
            updatedEditableProperties: {
              name: inputGroup.name,
              position: inputGroup.position,
              isVisible: inputGroup.isVisible,
              ...(isDefined(inputGroup.isCollapsedByDefault)
                ? { isCollapsedByDefault: inputGroup.isCollapsedByDefault }
                : {}),
            },
            shouldOverride,
            callerApplicationUniversalIdentifier:
              applicationUniversalIdentifier,
            workspaceCustomApplicationUniversalIdentifier:
              applicationUniversalIdentifier,
          });

        groupsToUpdate.push({
          ...existingGroup,
          ...sanitizedGroupProps,
          overrides,
          updatedAt: now,
        });
      }
    }

    for (const existingGroup of existingGroups) {
      if (!inputGroupIds.has(existingGroup.id)) {
        groupsToDeactivate.push(existingGroup);
      }
    }

    // Build optimistic maps so that newly created groups can be resolved when
    // computing viewFieldGroupUniversalIdentifier for view field updates.
    const optimisticFlatViewFieldGroupMaps: FlatViewFieldGroupMaps =
      groupsToCreate.reduce(
        (maps, group) =>
          addFlatEntityToFlatEntityMapsOrThrow({
            flatEntity: group,
            flatEntityMaps: maps,
          }),
        flatViewFieldGroupMaps,
      );

    const viewFieldsToUpdate = existingViewFields.flatMap((existingField) => {
      const inputGroup = inputGroups.find((g) =>
        g.fields.some((f) => f.viewFieldId === existingField.id),
      );

      if (!isDefined(inputGroup)) {
        return [];
      }

      const inputField = inputGroup.fields.find(
        (f) => f.viewFieldId === existingField.id,
      );

      if (!isDefined(inputField)) {
        return [];
      }

      const newViewFieldGroupId = inputGroup.id;

      const effectiveExistingField = resolveEffectiveFlatEntity({
        metadataName: 'viewField',
        flatEntity: existingField,
      });

      const hasChanged =
        effectiveExistingField.isVisible !== inputField.isVisible ||
        effectiveExistingField.position !== inputField.position ||
        effectiveExistingField.viewFieldGroupId !== newViewFieldGroupId ||
        this.hasConditionalAvailabilityChanged({
          effectiveExistingField,
          inputField,
        });

      if (!hasChanged) {
        return [];
      }

      const {
        viewFieldGroupUniversalIdentifier: _viewFieldGroupUniversalIdentifier,
      } = resolveEntityRelationUniversalIdentifiers({
        metadataName: 'viewField',
        foreignKeyValues: {
          viewFieldGroupId: newViewFieldGroupId,
        },
        flatEntityMaps: {
          flatViewFieldGroupMaps: optimisticFlatViewFieldGroupMaps,
        },
      });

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
            viewFieldGroupId: newViewFieldGroupId,
            ...(inputField.conditionalAvailability !== undefined && {
              conditionalAvailability: inputField.conditionalAvailability,
            }),
          },
          shouldOverride,
          callerApplicationUniversalIdentifier: applicationUniversalIdentifier,
          workspaceCustomApplicationUniversalIdentifier:
            applicationUniversalIdentifier,
        });

      const updatedField: FlatViewField = {
        ...existingField,
        ...sanitizedFieldProps,
        overrides,
        updatedAt: now,
      };

      if (sanitizedFieldProps.viewFieldGroupId !== undefined) {
        const resolved = resolveEntityRelationUniversalIdentifiers({
          metadataName: 'viewField',
          foreignKeyValues: {
            viewFieldGroupId: updatedField.viewFieldGroupId,
          },
          flatEntityMaps: {
            flatViewFieldGroupMaps: optimisticFlatViewFieldGroupMaps,
          },
        });

        updatedField.viewFieldGroupUniversalIdentifier =
          resolved.viewFieldGroupUniversalIdentifier;
      }

      if (isDefined(overrides)) {
        updatedField.universalOverrides =
          fromViewFieldOverridesToUniversalOverrides({
            overrides,
            viewFieldGroupUniversalIdentifierById:
              optimisticFlatViewFieldGroupMaps.universalIdentifierById,
          });
      } else {
        updatedField.universalOverrides = null;
      }

      return [updatedField];
    });

    const viewFieldsToCreate: FlatViewField[] = [];

    for (const inputGroup of inputGroups) {
      for (const inputField of inputGroup.fields) {
        if (
          isDefined(inputField.viewFieldId) ||
          !isDefined(inputField.fieldMetadataId)
        ) {
          continue;
        }

        const existingField = existingViewFields.find(
          (field) => field.fieldMetadataId === inputField.fieldMetadataId,
        );

        if (isDefined(existingField)) {
          const {
            viewFieldGroupUniversalIdentifier:
              newViewFieldGroupUniversalIdentifier,
          } = resolveEntityRelationUniversalIdentifiers({
            metadataName: 'viewField',
            foreignKeyValues: {
              viewFieldGroupId: inputGroup.id,
            },
            flatEntityMaps: {
              flatViewFieldGroupMaps: optimisticFlatViewFieldGroupMaps,
            },
          });

          const shouldOverride = isCallerOverridingEntity({
            callerApplicationUniversalIdentifier:
              applicationUniversalIdentifier,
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
                viewFieldGroupId: inputGroup.id,
                ...(inputField.conditionalAvailability !== undefined && {
                  conditionalAvailability: inputField.conditionalAvailability,
                }),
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

          if (sanitizedFieldProps.viewFieldGroupId !== undefined) {
            updatedField.viewFieldGroupUniversalIdentifier =
              newViewFieldGroupUniversalIdentifier;
          }

          if (isDefined(overrides)) {
            updatedField.universalOverrides =
              fromViewFieldOverridesToUniversalOverrides({
                overrides,
                viewFieldGroupUniversalIdentifierById:
                  optimisticFlatViewFieldGroupMaps.universalIdentifierById,
              });
          } else {
            updatedField.universalOverrides = null;
          }

          viewFieldsToUpdate.push(updatedField);
          continue;
        }

        const fieldMetadata = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: inputField.fieldMetadataId,
          flatEntityMaps: flatFieldMetadataMaps,
        });

        if (
          !isDefined(fieldMetadata) ||
          !isFieldMetadataEligibleForFieldsWidget({
            fieldName: fieldMetadata.name,
            fieldType: fieldMetadata.type,
            isLabelIdentifierField:
              fieldMetadata.id === labelIdentifierFieldMetadataId,
          })
        ) {
          continue;
        }

        const {
          fieldMetadataUniversalIdentifier,
          viewUniversalIdentifier,
          viewFieldGroupUniversalIdentifier,
        } = resolveEntityRelationUniversalIdentifiers({
          metadataName: 'viewField',
          foreignKeyValues: {
            fieldMetadataId: inputField.fieldMetadataId,
            viewId,
            viewFieldGroupId: inputGroup.id,
          },
          flatEntityMaps: {
            flatFieldMetadataMaps,
            flatViewMaps,
            flatViewFieldGroupMaps: optimisticFlatViewFieldGroupMaps,
          },
        });

        viewFieldsToCreate.push({
          id: v7(),
          workspaceId,
          applicationId,
          universalIdentifier: v4(),
          applicationUniversalIdentifier,
          fieldMetadataId: inputField.fieldMetadataId,
          fieldMetadataUniversalIdentifier,
          viewId,
          viewUniversalIdentifier,
          viewFieldGroupId: inputGroup.id,
          viewFieldGroupUniversalIdentifier,
          isVisible: inputField.isVisible,
          size: DEFAULT_VIEW_FIELD_SIZE,
          position: inputField.position,
          aggregateOperation: null,
          relationTargetFieldMetadataId: null,
          relationScope: null,
          relationTargetFieldMetadataUniversalIdentifier: null,
          universalRelationScope: null,
          label: null,
          conditionalAvailability: inputField.conditionalAvailability ?? null,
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
    }

    const {
      toHardDelete: customGroupsToDelete,
      toDeactivate: deactivatedGroupUpdates,
    } = splitEntitiesByRemovalStrategy({
      metadataName: 'viewFieldGroup',
      entitiesToRemove: groupsToDeactivate,
      workspaceCustomApplicationUniversalIdentifier:
        applicationUniversalIdentifier,
      now,
    });

    const reusedViewFields = reuseRemovedFlatEntities({
      metadataName: 'viewField',
      flatEntitiesToCreate: viewFieldsToCreate,
      flatEntityMaps: flatViewFieldMaps,
      isSameElement: isSameCanonicalViewField,
      workspaceCustomApplicationUniversalIdentifier:
        applicationUniversalIdentifier,
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewFieldGroup: {
              flatEntityToCreate: groupsToCreate,
              flatEntityToDelete: customGroupsToDelete,
              flatEntityToUpdate: [
                ...groupsToUpdate,
                ...deactivatedGroupUpdates,
              ],
            },
            viewField: {
              flatEntityToCreate: reusedViewFields.flatEntitiesToCreate,
              flatEntityToDelete: [],
              flatEntityToUpdate: [
                ...viewFieldsToUpdate,
                ...reusedViewFields.flatEntitiesToReactivate,
              ],
            },
          },
          workspaceId,
          isSystemBuild: false,
          authContext,
          applicationUniversalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while upserting fields widget',
      );
    }
  }

  private async upsertFieldsWidgetWithFields({
    inputFields,
    existingGroups,
    existingViewFields,
    flatViewFieldMaps,
    viewId,
    workspaceId,
    applicationId,
    applicationUniversalIdentifier,
    labelIdentifierFieldMetadataId,
    flatFieldMetadataMaps,
    flatViewMaps,
    authContext,
  }: {
    inputFields: UpsertFieldsWidgetFieldInput[];
    existingGroups: FlatViewFieldGroup[];
    existingViewFields: FlatViewField[];
    flatViewFieldMaps: FlatEntityMaps<FlatViewField>;
    viewId: string;
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
    labelIdentifierFieldMetadataId: string | null;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
    flatViewMaps: FlatViewMaps;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<void> {
    const now = new Date().toISOString();

    const groupsToDeactivate: FlatViewFieldGroup[] = [...existingGroups];

    const viewFieldsToUpdate = existingViewFields.flatMap((existingField) => {
      const inputField = inputFields.find(
        (f) => f.viewFieldId === existingField.id,
      );

      if (!isDefined(inputField)) {
        return [];
      }

      const effectiveExistingField = resolveEffectiveFlatEntity({
        metadataName: 'viewField',
        flatEntity: existingField,
      });

      const hasChanged =
        effectiveExistingField.isVisible !== inputField.isVisible ||
        effectiveExistingField.position !== inputField.position ||
        effectiveExistingField.viewFieldGroupId !== null ||
        this.hasConditionalAvailabilityChanged({
          effectiveExistingField,
          inputField,
        });

      if (!hasChanged) {
        return [];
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
            viewFieldGroupId: null as string | null,
            ...(inputField.conditionalAvailability !== undefined && {
              conditionalAvailability: inputField.conditionalAvailability,
            }),
          },
          shouldOverride,
          callerApplicationUniversalIdentifier: applicationUniversalIdentifier,
          workspaceCustomApplicationUniversalIdentifier:
            applicationUniversalIdentifier,
        });

      const updatedField: FlatViewField = {
        ...existingField,
        ...sanitizedFieldProps,
        overrides,
        updatedAt: now,
      };

      if (sanitizedFieldProps.viewFieldGroupId !== undefined) {
        updatedField.viewFieldGroupUniversalIdentifier = null;
      }

      if (isDefined(overrides)) {
        updatedField.universalOverrides =
          fromViewFieldOverridesToUniversalOverrides({
            overrides,
            viewFieldGroupUniversalIdentifierById: {},
          });
      } else {
        updatedField.universalOverrides = null;
      }

      return [updatedField];
    });

    const viewFieldsToCreate: FlatViewField[] = [];

    for (const inputField of inputFields) {
      if (
        isDefined(inputField.viewFieldId) ||
        !isDefined(inputField.fieldMetadataId)
      ) {
        continue;
      }

      const existingField = existingViewFields.find(
        (field) => field.fieldMetadataId === inputField.fieldMetadataId,
      );

      if (isDefined(existingField)) {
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
              viewFieldGroupId: null,
              ...(inputField.conditionalAvailability !== undefined && {
                conditionalAvailability: inputField.conditionalAvailability,
              }),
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

        if (sanitizedFieldProps.viewFieldGroupId !== undefined) {
          updatedField.viewFieldGroupUniversalIdentifier = null;
        }

        if (isDefined(overrides)) {
          updatedField.universalOverrides =
            fromViewFieldOverridesToUniversalOverrides({
              overrides,
              viewFieldGroupUniversalIdentifierById: {},
            });
        } else {
          updatedField.universalOverrides = null;
        }

        viewFieldsToUpdate.push(updatedField);
        continue;
      }

      const fieldMetadata = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: inputField.fieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      });

      if (
        !isDefined(fieldMetadata) ||
        !isFieldMetadataEligibleForFieldsWidget({
          fieldName: fieldMetadata.name,
          fieldType: fieldMetadata.type,
          isLabelIdentifierField:
            fieldMetadata.id === labelIdentifierFieldMetadataId,
        })
      ) {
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

      viewFieldsToCreate.push({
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
        size: DEFAULT_VIEW_FIELD_SIZE,
        position: inputField.position,
        aggregateOperation: null,
        relationTargetFieldMetadataId: null,
        relationScope: null,
        relationTargetFieldMetadataUniversalIdentifier: null,
        universalRelationScope: null,
        label: null,
        conditionalAvailability: inputField.conditionalAvailability ?? null,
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

    const {
      toHardDelete: customGroupsToDelete,
      toDeactivate: deactivatedGroupUpdates,
    } = splitEntitiesByRemovalStrategy({
      metadataName: 'viewFieldGroup',
      entitiesToRemove: groupsToDeactivate,
      workspaceCustomApplicationUniversalIdentifier:
        applicationUniversalIdentifier,
      now,
    });

    const reusedViewFields = reuseRemovedFlatEntities({
      metadataName: 'viewField',
      flatEntitiesToCreate: viewFieldsToCreate,
      flatEntityMaps: flatViewFieldMaps,
      isSameElement: isSameCanonicalViewField,
      workspaceCustomApplicationUniversalIdentifier:
        applicationUniversalIdentifier,
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewFieldGroup: {
              flatEntityToCreate: [],
              flatEntityToDelete: customGroupsToDelete,
              flatEntityToUpdate: deactivatedGroupUpdates,
            },
            viewField: {
              flatEntityToCreate: reusedViewFields.flatEntitiesToCreate,
              flatEntityToDelete: [],
              flatEntityToUpdate: [
                ...viewFieldsToUpdate,
                ...reusedViewFields.flatEntitiesToReactivate,
              ],
            },
          },
          workspaceId,
          isSystemBuild: false,
          authContext,
          applicationUniversalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while upserting fields widget',
      );
    }
  }

  private buildGroupToCreate({
    inputGroup,
    viewId,
    workspaceId,
    applicationId,
    applicationUniversalIdentifier,
    now,
    flatViewMaps,
  }: {
    inputGroup: UpsertFieldsWidgetGroupInput;
    viewId: string;
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
    now: string;
    flatViewMaps: FlatViewMaps;
  }): FlatViewFieldGroup {
    const { viewUniversalIdentifier } =
      resolveEntityRelationUniversalIdentifiers({
        metadataName: 'viewFieldGroup',
        foreignKeyValues: { viewId },
        flatEntityMaps: { flatViewMaps },
      });

    return {
      id: inputGroup.id,
      workspaceId,
      applicationId,
      universalIdentifier: inputGroup.id,
      applicationUniversalIdentifier,
      name: inputGroup.name,
      position: inputGroup.position,
      isVisible: inputGroup.isVisible,
      isCollapsedByDefault: inputGroup.isCollapsedByDefault ?? false,
      viewId,
      viewUniversalIdentifier,
      isActive: true,
      isSystemSideEffect: false,
      overrides: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      viewFieldIds: [],
      viewFieldUniversalIdentifiers: [],
    };
  }

  private hasConditionalAvailabilityChanged({
    effectiveExistingField,
    inputField,
  }: {
    effectiveExistingField: Pick<FlatViewField, 'conditionalAvailability'>;
    inputField: Pick<UpsertFieldsWidgetFieldInput, 'conditionalAvailability'>;
  }): boolean {
    return (
      inputField.conditionalAvailability !== undefined &&
      !fastDeepEqual(
        effectiveExistingField.conditionalAvailability,
        inputField.conditionalAvailability,
      )
    );
  }

  private hasGroupChanged(
    existing: FlatViewFieldGroup,
    input: UpsertFieldsWidgetGroupInput,
  ): boolean {
    const effectiveExisting = resolveEffectiveFlatEntity({
      metadataName: 'viewFieldGroup',
      flatEntity: existing,
    });

    return (
      effectiveExisting.name !== input.name ||
      effectiveExisting.position !== input.position ||
      effectiveExisting.isVisible !== input.isVisible ||
      (isDefined(input.isCollapsedByDefault) &&
        effectiveExisting.isCollapsedByDefault !== input.isCollapsedByDefault)
    );
  }
}
