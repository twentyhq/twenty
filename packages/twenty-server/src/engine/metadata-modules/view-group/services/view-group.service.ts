import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { assertViewGroupFieldValuesAreAvailableOrThrow } from 'src/engine/metadata-modules/flat-view-group/utils/assert-view-group-field-values-are-available-or-throw.util';
import { buildIsSameViewGroup } from 'src/engine/metadata-modules/flat-view-group/utils/build-is-same-view-group.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { reuseRemovedFlatEntities } from 'src/engine/metadata-modules/overrides/utils/reuse-removed-flat-entities.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findActiveFlatEntityById } from 'src/engine/metadata-modules/overrides/utils/find-active-flat-entity-by-id.util';
import { splitEntitiesByRemovalStrategy } from 'src/engine/metadata-modules/flat-entity/utils/split-entities-by-removal-strategy.util';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { type FlatViewGroup } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group.type';
import { findManyFlatViewChildrenVisibleToCaller } from 'src/engine/metadata-modules/flat-view/utils/find-many-flat-view-children-visible-to-caller.util';
import { sortViewGroupsByPosition } from 'src/engine/metadata-modules/flat-view/utils/sort-view-groups-by-position.util';
import { fromCreateViewGroupInputToFlatViewGroupToCreate } from 'src/engine/metadata-modules/flat-view-group/utils/from-create-view-group-input-to-flat-view-group-to-create.util';
import { fromDestroyViewGroupInputToFlatViewGroupOrThrow } from 'src/engine/metadata-modules/flat-view-group/utils/from-destroy-view-group-input-to-flat-view-group-or-throw.util';
import { fromUpdateViewGroupInputToFlatViewGroupToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-group/utils/from-update-view-group-input-to-flat-view-group-to-update-or-throw.util';
import { CreateViewGroupInput } from 'src/engine/metadata-modules/view-group/dtos/inputs/create-view-group.input';
import { DeleteViewGroupInput } from 'src/engine/metadata-modules/view-group/dtos/inputs/delete-view-group.input';
import { DestroyViewGroupInput } from 'src/engine/metadata-modules/view-group/dtos/inputs/destroy-view-group.input';
import { UpdateViewGroupInput } from 'src/engine/metadata-modules/view-group/dtos/inputs/update-view-group.input';
import { ViewGroupDTO } from 'src/engine/metadata-modules/view-group/dtos/view-group.dto';
import {
  ViewGroupException,
  ViewGroupExceptionCode,
  ViewGroupExceptionMessageKey,
  generateViewGroupExceptionMessage,
  generateViewGroupUserFriendlyExceptionMessage,
} from 'src/engine/metadata-modules/view-group/exceptions/view-group.exception';
import { fromFlatViewGroupToViewGroupDto } from 'src/engine/metadata-modules/view-group/utils/from-flat-view-group-to-view-group-dto.util';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';

@Injectable()
export class ViewGroupService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly applicationService: ApplicationService,
    private readonly metadataVisibilityService: MetadataVisibilityService,
  ) {}

  async createOne({
    createViewGroupInput,
    workspaceId,
    authContext,
  }: {
    createViewGroupInput: CreateViewGroupInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewGroupDTO> {
    const [createdViewGroup] = await this.createMany({
      authContext,
      workspaceId,
      createViewGroupInputs: [createViewGroupInput],
    });

    if (!isDefined(createdViewGroup)) {
      throw new ViewGroupException(
        'Failed to create view group',
        ViewGroupExceptionCode.INVALID_VIEW_GROUP_DATA,
      );
    }

    return createdViewGroup;
  }

  async createMany({
    createViewGroupInputs,
    workspaceId,
    authContext,
  }: {
    createViewGroupInputs: CreateViewGroupInput[];
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewGroupDTO[]> {
    if (createViewGroupInputs.length === 0) {
      return [];
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const { flatViewMaps, flatViewGroupMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewMaps', 'flatViewGroupMaps'],
        },
      );

    const flatViewGroupsToCreate = createViewGroupInputs.map(
      (createViewGroupInput) => {
        const flatView = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: createViewGroupInput.viewId,
          flatEntityMaps: flatViewMaps,
        });
        const mainGroupByFieldMetadataId = isDefined(flatView)
          ? resolveEffectiveFlatEntityProperty({
              metadataName: 'view',
              flatEntity: flatView,
              property: 'mainGroupByFieldMetadataId',
            })
          : undefined;

        if (!isDefined(mainGroupByFieldMetadataId)) {
          throw new ViewGroupException(
            'The associated view is not a grouped view: mainGroupByFieldMetadataId is missing.',
            ViewGroupExceptionCode.MISSING_MAIN_GROUP_BY_FIELD_METADATA_ID,
          );
        }

        return fromCreateViewGroupInputToFlatViewGroupToCreate({
          createViewGroupInput,
          flatApplication: workspaceCustomFlatApplication,
          flatViewMaps,
        });
      },
    );

    const {
      flatEntitiesToCreate,
      flatEntitiesToReactivate,
      resultingUniversalIdentifiers,
    } = reuseRemovedFlatEntities({
      metadataName: 'viewGroup',
      flatEntitiesToCreate: flatViewGroupsToCreate,
      flatEntityMaps: flatViewGroupMaps,
      isSameElement: buildIsSameViewGroup({
        flatViews: Object.values(flatViewMaps.byUniversalIdentifier).filter(
          isDefined,
        ),
      }),
      workspaceCustomApplicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    });

    assertViewGroupFieldValuesAreAvailableOrThrow({
      flatViewGroupsToSave: [
        ...flatEntitiesToCreate,
        ...flatEntitiesToReactivate,
      ],
      flatViewGroupMaps,
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewGroup: {
              flatEntityToCreate: flatEntitiesToCreate,
              flatEntityToDelete: [],
              flatEntityToUpdate: flatEntitiesToReactivate,
            },
          },
          workspaceId,
          isSystemBuild: false,
          authContext,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while creating view groups',
      );
    }

    const { flatViewGroupMaps: recomputedExistingFlatViewGroupMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewGroupMaps'],
        },
      );

    return resultingUniversalIdentifiers.map((universalIdentifier) =>
      fromFlatViewGroupToViewGroupDto(
        findFlatEntityByUniversalIdentifierOrThrow({
          universalIdentifier,
          flatEntityMaps: recomputedExistingFlatViewGroupMaps,
        }),
      ),
    );
  }

  async updateOne({
    updateViewGroupInput,
    workspaceId,
    authContext,
  }: {
    workspaceId: string;
    updateViewGroupInput: UpdateViewGroupInput;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewGroupDTO> {
    const [updatedViewGroup] = await this.updateMany({
      authContext,
      updateViewGroupInputs: [updateViewGroupInput],
      workspaceId,
    });

    if (!isDefined(updatedViewGroup)) {
      throw new ViewGroupException(
        'Failed to update view group',
        ViewGroupExceptionCode.INVALID_VIEW_GROUP_DATA,
      );
    }

    return updatedViewGroup;
  }

  async updateMany({
    updateViewGroupInputs,
    workspaceId,
    authContext,
  }: {
    updateViewGroupInputs: UpdateViewGroupInput[];
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewGroupDTO[]> {
    if (updateViewGroupInputs.length === 0) {
      return [];
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const { flatViewGroupMaps: existingFlatViewGroupMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewGroupMaps'],
        },
      );

    const flatViewGroupsToUpdate = updateViewGroupInputs.map(
      (updateViewGroupInput) =>
        fromUpdateViewGroupInputToFlatViewGroupToUpdateOrThrow({
          callerApplicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
          workspaceCustomApplicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
          flatViewGroupMaps: existingFlatViewGroupMaps,
          updateViewGroupInput,
        }),
    );

    assertViewGroupFieldValuesAreAvailableOrThrow({
      flatViewGroupsToSave: flatViewGroupsToUpdate.filter(
        ({ universalIdentifier, fieldValue }) =>
          existingFlatViewGroupMaps.byUniversalIdentifier[universalIdentifier]
            ?.fieldValue !== fieldValue,
      ),
      flatViewGroupMaps: existingFlatViewGroupMaps,
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewGroup: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: flatViewGroupsToUpdate,
            },
          },
          workspaceId,
          isSystemBuild: false,
          authContext,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while updating view groups',
      );
    }

    const { flatViewGroupMaps: recomputedExistingFlatViewGroupMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewGroupMaps'],
        },
      );

    return updateViewGroupInputs.map(({ id }) =>
      fromFlatViewGroupToViewGroupDto(
        findFlatEntityByIdInFlatEntityMapsOrThrow({
          flatEntityId: id,
          flatEntityMaps: recomputedExistingFlatViewGroupMaps,
        }),
      ),
    );
  }

  async deleteOne({
    deleteViewGroupInput,
    workspaceId,
    authContext,
  }: {
    deleteViewGroupInput: DeleteViewGroupInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewGroupDTO> {
    return this.destroyOne({
      authContext,
      destroyViewGroupInput: deleteViewGroupInput,
      workspaceId,
    });
  }

  async destroyOne({
    destroyViewGroupInput,
    workspaceId,
    authContext,
  }: {
    destroyViewGroupInput: DestroyViewGroupInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewGroupDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const { flatViewGroupMaps: existingFlatViewGroupMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewGroupMaps'],
        },
      );

    const existingFlatViewGroup =
      fromDestroyViewGroupInputToFlatViewGroupOrThrow({
        destroyViewGroupInput,
        flatViewGroupMaps: existingFlatViewGroupMaps,
      });

    const { toHardDelete, toDeactivate } = splitEntitiesByRemovalStrategy({
      metadataName: 'viewGroup',
      entitiesToRemove: [existingFlatViewGroup],
      workspaceCustomApplicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      now: new Date().toISOString(),
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewGroup: {
              flatEntityToCreate: [],
              flatEntityToDelete: toHardDelete,
              flatEntityToUpdate: toDeactivate,
            },
          },
          workspaceId,
          isSystemBuild: false,
          authContext,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while destroying view group',
      );
    }

    return fromFlatViewGroupToViewGroupDto(existingFlatViewGroup);
  }

  async findByWorkspaceId({
    workspaceId,
  }: {
    workspaceId: string;
  }): Promise<ViewGroupDTO[]> {
    const flatViewGroups = await this.findManyFlatViewGroupsVisibleToCaller({
      workspaceId,
    });

    return flatViewGroups.map(fromFlatViewGroupToViewGroupDto);
  }

  async findByViewId({
    workspaceId,
    viewId,
  }: {
    workspaceId: string;
    viewId: string;
  }): Promise<ViewGroupDTO[]> {
    const flatViewGroups = await this.findManyFlatViewGroupsVisibleToCaller({
      workspaceId,
      viewId,
    });

    return flatViewGroups.map(fromFlatViewGroupToViewGroupDto);
  }

  private async findManyFlatViewGroupsVisibleToCaller({
    workspaceId,
    viewId,
  }: {
    workspaceId: string;
    viewId?: string;
  }): Promise<FlatViewGroup[]> {
    const { flatViewGroupMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewGroupMaps'],
        },
      );
    const visibleFlatViewById =
      await this.metadataVisibilityService.findVisibleFlatViewById(workspaceId);

    return sortViewGroupsByPosition(
      findManyFlatViewChildrenVisibleToCaller({
        visibleFlatViewById,
        flatViewChildMaps: flatViewGroupMaps,
        flatViewChildIdsKey: 'viewGroupIds',
        viewId,
      }),
    );
  }

  async findByIdOrThrow({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<ViewGroupDTO> {
    const { flatViewGroupMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewGroupMaps'],
        },
      );
    const visibleFlatViewById =
      await this.metadataVisibilityService.findVisibleFlatViewById(workspaceId);
    const flatViewGroup = findActiveFlatEntityById({
      metadataName: 'viewGroup',
      flatEntityId: id,
      flatEntityMaps: flatViewGroupMaps,
    });

    if (
      !isDefined(flatViewGroup) ||
      !visibleFlatViewById.has(flatViewGroup.viewId)
    ) {
      throw new ViewGroupException(
        generateViewGroupExceptionMessage(
          ViewGroupExceptionMessageKey.VIEW_GROUP_NOT_FOUND,
          id,
        ),
        ViewGroupExceptionCode.VIEW_GROUP_NOT_FOUND,
        {
          userFriendlyMessage: generateViewGroupUserFriendlyExceptionMessage(
            ViewGroupExceptionMessageKey.VIEW_GROUP_NOT_FOUND,
          ),
        },
      );
    }

    return fromFlatViewGroupToViewGroupDto(flatViewGroup);
  }
}
