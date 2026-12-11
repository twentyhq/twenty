import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { FlatEntityMapsVisibleToCallerService } from 'src/engine/permissions/metadata-permissions/services/flat-entity-maps-visible-to-caller.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { findManyFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { type FlatViewGroup } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group.type';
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

@Injectable()
export class ViewGroupService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly flatEntityMapsVisibleToCallerService: FlatEntityMapsVisibleToCallerService,
    private readonly applicationService: ApplicationService,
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

    const { flatViewMaps } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewMaps'],
          authContext,
        },
      );

    const flatViewGroupsToCreate = createViewGroupInputs.map(
      (createViewGroupInput) => {
        const mainGroupByFieldMetadataId = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: createViewGroupInput.viewId,
          flatEntityMaps: flatViewMaps,
        })?.mainGroupByFieldMetadataId;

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

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewGroup: {
              flatEntityToCreate: flatViewGroupsToCreate,
              flatEntityToDelete: [],
              flatEntityToUpdate: [],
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
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewGroupMaps'],
          authContext,
        },
      );

    return findManyFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityIds: flatViewGroupsToCreate.map((el) => el.id),
      flatEntityMaps: recomputedExistingFlatViewGroupMaps,
    }).map(fromFlatViewGroupToViewGroupDto);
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
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewGroupMaps'],
          authContext,
        },
      );

    const flatViewGroupsToUpdate = updateViewGroupInputs.map(
      (updateViewGroupInput) =>
        fromUpdateViewGroupInputToFlatViewGroupToUpdateOrThrow({
          flatViewGroupMaps: existingFlatViewGroupMaps,
          updateViewGroupInput,
        }),
    );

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
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewGroupMaps'],
          authContext,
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
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewGroupMaps'],
          authContext,
        },
      );

    const existingViewGroupToDelete =
      fromDestroyViewGroupInputToFlatViewGroupOrThrow({
        destroyViewGroupInput,
        flatViewGroupMaps: existingFlatViewGroupMaps,
      });

    const existingFlatViewGroup = findFlatEntityByUniversalIdentifierOrThrow({
      universalIdentifier: existingViewGroupToDelete.universalIdentifier,
      flatEntityMaps: existingFlatViewGroupMaps,
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewGroup: {
              flatEntityToCreate: [],
              flatEntityToDelete: [existingViewGroupToDelete],
              flatEntityToUpdate: [],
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
    if (!isDefined(viewId)) {
      const { flatViewGroupMaps } =
        await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
          {
            workspaceId,
            flatMapsKeys: ['flatViewGroupMaps'],
          },
        );

      return sortViewGroupsByPosition(
        Object.values(flatViewGroupMaps.byUniversalIdentifier).filter(
          isDefined,
        ),
      );
    }

    const { flatViewMaps } =
      await this.flatEntityMapsVisibleToCallerService.findFlatEntityMapsByIdsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewMaps'],
          flatEntityIds: [viewId],
        },
      );
    const { flatViewGroupMaps } =
      await this.flatEntityMapsVisibleToCallerService.findFlatEntityMapsByIdsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewGroupMaps'],
          flatEntityIds: Object.values(flatViewMaps.byUniversalIdentifier)
            .filter(isDefined)
            .flatMap(({ viewGroupIds }) => viewGroupIds),
        },
      );

    return sortViewGroupsByPosition(
      Object.values(flatViewGroupMaps.byUniversalIdentifier).filter(isDefined),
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
      await this.flatEntityMapsVisibleToCallerService.findFlatEntityMapsByIdsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewGroupMaps'],
          flatEntityIds: [id],
        },
      );
    const flatViewGroup = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: id,
      flatEntityMaps: flatViewGroupMaps,
    });

    if (!isDefined(flatViewGroup)) {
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
