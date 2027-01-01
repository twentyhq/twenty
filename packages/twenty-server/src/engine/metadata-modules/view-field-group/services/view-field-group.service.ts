import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { splitEntitiesByRemovalStrategy } from 'src/engine/metadata-modules/flat-entity/utils/split-entities-by-removal-strategy.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { findManyFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { fromCreateViewFieldGroupInputToFlatViewFieldGroupToCreate } from 'src/engine/metadata-modules/flat-view-field-group/utils/from-create-view-field-group-input-to-flat-view-field-group-to-create.util';
import { fromDestroyViewFieldGroupInputToFlatViewFieldGroupOrThrow } from 'src/engine/metadata-modules/flat-view-field-group/utils/from-destroy-view-field-group-input-to-flat-view-field-group-or-throw.util';
import { fromUpdateViewFieldGroupInputToFlatViewFieldGroupToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-field-group/utils/from-update-view-field-group-input-to-flat-view-field-group-to-update-or-throw.util';
import { CreateViewFieldGroupInput } from 'src/engine/metadata-modules/view-field-group/dtos/inputs/create-view-field-group.input';
import { DeleteViewFieldGroupInput } from 'src/engine/metadata-modules/view-field-group/dtos/inputs/delete-view-field-group.input';
import { DestroyViewFieldGroupInput } from 'src/engine/metadata-modules/view-field-group/dtos/inputs/destroy-view-field-group.input';
import { UpdateViewFieldGroupInput } from 'src/engine/metadata-modules/view-field-group/dtos/inputs/update-view-field-group.input';
import { ViewFieldGroupDTO } from 'src/engine/metadata-modules/view-field-group/dtos/view-field-group.dto';
import {
  ViewFieldGroupException,
  ViewFieldGroupExceptionCode,
} from 'src/engine/metadata-modules/view-field-group/exceptions/view-field-group.exception';
import { fromFlatViewFieldGroupToViewFieldGroupDto } from 'src/engine/metadata-modules/view-field-group/utils/from-flat-view-field-group-to-view-field-group-dto.util';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';

@Injectable()
export class ViewFieldGroupService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly applicationService: ApplicationService,
    private readonly metadataVisibilityService: MetadataVisibilityService,
  ) {}

  async createOne({
    createViewFieldGroupInput,
    workspaceId,
    authContext,
  }: {
    createViewFieldGroupInput: CreateViewFieldGroupInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewFieldGroupDTO> {
    const [createdViewFieldGroup] = await this.createMany({
      authContext,
      workspaceId,
      createViewFieldGroupInputs: [createViewFieldGroupInput],
    });

    if (!isDefined(createdViewFieldGroup)) {
      throw new ViewFieldGroupException(
        'Failed to create view field group',
        ViewFieldGroupExceptionCode.INVALID_VIEW_FIELD_GROUP_DATA,
      );
    }

    return createdViewFieldGroup;
  }

  async createMany({
    createViewFieldGroupInputs,
    workspaceId,
    authContext,
  }: {
    createViewFieldGroupInputs: CreateViewFieldGroupInput[];
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewFieldGroupDTO[]> {
    if (createViewFieldGroupInputs.length === 0) {
      return [];
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const { flatViewMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewMaps'],
        },
      );

    const flatViewFieldGroupsToCreate = createViewFieldGroupInputs.map(
      (createViewFieldGroupInput) =>
        fromCreateViewFieldGroupInputToFlatViewFieldGroupToCreate({
          createViewFieldGroupInput,
          flatApplication: workspaceCustomFlatApplication,
          flatViewMaps,
        }),
    );

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewFieldGroup: {
              flatEntityToCreate: flatViewFieldGroupsToCreate,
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
        'Multiple validation errors occurred while creating view field groups',
      );
    }

    const { flatViewFieldGroupMaps: recomputedExistingFlatViewFieldGroupMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFieldGroupMaps'],
        },
      );

    return findManyFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityIds: flatViewFieldGroupsToCreate.map((entity) => entity.id),
      flatEntityMaps: recomputedExistingFlatViewFieldGroupMaps,
    }).map(fromFlatViewFieldGroupToViewFieldGroupDto);
  }

  async updateOne({
    updateViewFieldGroupInput,
    workspaceId,
    authContext,
  }: {
    workspaceId: string;
    updateViewFieldGroupInput: UpdateViewFieldGroupInput;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewFieldGroupDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const { flatViewFieldGroupMaps: existingFlatViewFieldGroupMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFieldGroupMaps'],
        },
      );

    const optimisticallyUpdatedFlatViewFieldGroup =
      fromUpdateViewFieldGroupInputToFlatViewFieldGroupToUpdateOrThrow({
        flatViewFieldGroupMaps: existingFlatViewFieldGroupMaps,
        updateViewFieldGroupInput,
        callerApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        workspaceCustomApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
      });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewFieldGroup: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: [optimisticallyUpdatedFlatViewFieldGroup],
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
        'Multiple validation errors occurred while updating view field group',
      );
    }

    const { flatViewFieldGroupMaps: recomputedExistingFlatViewFieldGroupMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFieldGroupMaps'],
        },
      );

    return fromFlatViewFieldGroupToViewFieldGroupDto(
      findFlatEntityByUniversalIdentifierOrThrow({
        universalIdentifier:
          optimisticallyUpdatedFlatViewFieldGroup.universalIdentifier,
        flatEntityMaps: recomputedExistingFlatViewFieldGroupMaps,
      }),
    );
  }

  async deleteOne({
    deleteViewFieldGroupInput,
    workspaceId,
    authContext,
  }: {
    deleteViewFieldGroupInput: DeleteViewFieldGroupInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewFieldGroupDTO> {
    return this.destroyOne({
      authContext,
      destroyViewFieldGroupInput: deleteViewFieldGroupInput,
      workspaceId,
    });
  }

  async destroyOne({
    destroyViewFieldGroupInput,
    workspaceId,
    authContext,
  }: {
    destroyViewFieldGroupInput: DestroyViewFieldGroupInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewFieldGroupDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const { flatViewFieldGroupMaps: existingFlatViewFieldGroupMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFieldGroupMaps'],
        },
      );

    const existingFlatViewFieldGroup =
      fromDestroyViewFieldGroupInputToFlatViewFieldGroupOrThrow({
        destroyViewFieldGroupInput,
        flatViewFieldGroupMaps: existingFlatViewFieldGroupMaps,
      });

    const { toHardDelete, toDeactivate } = splitEntitiesByRemovalStrategy({
      metadataName: 'viewFieldGroup',
      entitiesToRemove: [existingFlatViewFieldGroup],
      workspaceCustomApplicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      now: new Date().toISOString(),
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewFieldGroup: {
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
        'Multiple validation errors occurred while destroying view field group',
      );
    }

    return fromFlatViewFieldGroupToViewFieldGroupDto(
      existingFlatViewFieldGroup,
    );
  }

  async findByViewId({
    workspaceId,
    viewId,
  }: {
    workspaceId: string;
    viewId: string;
  }): Promise<ViewFieldGroupDTO[]> {
    const { flatViewFieldGroupMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFieldGroupMaps'],
        },
      );
    const visibleFlatViewById =
      await this.metadataVisibilityService.findVisibleFlatViewById(workspaceId);

    if (!visibleFlatViewById.has(viewId)) {
      return [];
    }

    return Object.values(flatViewFieldGroupMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter((group) => group.viewId === viewId)
      .map(fromFlatViewFieldGroupToViewFieldGroupDto)
      .sort((a, b) => a.position - b.position);
  }

  async findByIdOrThrow({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<ViewFieldGroupDTO> {
    const { flatViewFieldGroupMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFieldGroupMaps'],
        },
      );
    const visibleFlatViewById =
      await this.metadataVisibilityService.findVisibleFlatViewById(workspaceId);

    const flatViewFieldGroup = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: id,
      flatEntityMaps: flatViewFieldGroupMaps,
    });

    if (!isDefined(flatViewFieldGroup)) {
      throw new ViewFieldGroupException(
        `View field group with id ${id} not found`,
        ViewFieldGroupExceptionCode.VIEW_FIELD_GROUP_NOT_FOUND,
      );
    }

    if (!visibleFlatViewById.has(flatViewFieldGroup.viewId)) {
      throw new ViewFieldGroupException(
        `View field group with id ${id} not found`,
        ViewFieldGroupExceptionCode.VIEW_FIELD_GROUP_NOT_FOUND,
      );
    }

    return fromFlatViewFieldGroupToViewFieldGroupDto(flatViewFieldGroup);
  }
}
