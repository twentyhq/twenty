import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { FlatEntityMapsVisibleToCallerService } from 'src/engine/permissions/metadata-permissions/services/flat-entity-maps-visible-to-caller.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { type FlatViewFilterGroup } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group.type';
import { sortByPositionInViewFilterGroup } from 'src/engine/metadata-modules/flat-view/utils/sort-by-position-in-view-filter-group.util';
import { fromCreateViewFilterGroupInputToFlatViewFilterGroupToCreate } from 'src/engine/metadata-modules/flat-view-filter-group/utils/from-create-view-filter-group-input-to-flat-view-filter-group-to-create.util';
import { fromDestroyViewFilterGroupInputToFlatViewFilterGroupOrThrow } from 'src/engine/metadata-modules/flat-view-filter-group/utils/from-destroy-view-filter-group-input-to-flat-view-filter-group-or-throw.util';
import { fromUpdateViewFilterGroupInputToFlatViewFilterGroupToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-filter-group/utils/from-update-view-filter-group-input-to-flat-view-filter-group-to-update-or-throw.util';
import {
  ViewFilterGroupException,
  ViewFilterGroupExceptionCode,
  ViewFilterGroupExceptionMessageKey,
  generateViewFilterGroupExceptionMessage,
  generateViewFilterGroupUserFriendlyExceptionMessage,
} from 'src/engine/metadata-modules/view-filter-group/exceptions/view-filter-group.exception';
import { type CreateViewFilterGroupInput } from 'src/engine/metadata-modules/view-filter-group/dtos/inputs/create-view-filter-group.input';
import { type DeleteViewFilterGroupInput } from 'src/engine/metadata-modules/view-filter-group/dtos/inputs/delete-view-filter-group.input';
import { type DestroyViewFilterGroupInput } from 'src/engine/metadata-modules/view-filter-group/dtos/inputs/destroy-view-filter-group.input';
import { type UpdateViewFilterGroupInput } from 'src/engine/metadata-modules/view-filter-group/dtos/inputs/update-view-filter-group.input';
import { type ViewFilterGroupDTO } from 'src/engine/metadata-modules/view-filter-group/dtos/view-filter-group.dto';
import { fromFlatViewFilterGroupToViewFilterGroupDto } from 'src/engine/metadata-modules/view-filter-group/utils/from-flat-view-filter-group-to-view-filter-group-dto.util';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@Injectable()
export class ViewFilterGroupService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly flatEntityMapsVisibleToCallerService: FlatEntityMapsVisibleToCallerService,
    private readonly applicationService: ApplicationService,
  ) {}

  async createOne({
    createViewFilterGroupInput,
    workspaceId,
    authContext,
  }: {
    createViewFilterGroupInput: CreateViewFilterGroupInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewFilterGroupDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const {
      flatViewMaps: existingFlatViewMaps,
      flatViewFilterGroupMaps: existingFlatViewFilterGroupMaps,
    } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewMaps', 'flatViewFilterGroupMaps'],
          authContext,
        },
      );

    const flatViewFilterGroupToCreate =
      fromCreateViewFilterGroupInputToFlatViewFilterGroupToCreate({
        createViewFilterGroupInput,
        flatApplication: workspaceCustomFlatApplication,
        flatViewMaps: existingFlatViewMaps,
        flatViewFilterGroupMaps: existingFlatViewFilterGroupMaps,
      });

    const buildAndRunResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewFilterGroup: {
              flatEntityToCreate: [flatViewFilterGroupToCreate],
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

    if (buildAndRunResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        buildAndRunResult,
        'Multiple validation errors occurred while creating view filter group',
      );
    }

    const {
      flatViewFilterGroupMaps: recomputedExistingFlatViewFilterGroupMaps,
    } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterGroupMaps'],
          authContext,
        },
      );

    return fromFlatViewFilterGroupToViewFilterGroupDto(
      findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: flatViewFilterGroupToCreate.id,
        flatEntityMaps: recomputedExistingFlatViewFilterGroupMaps,
      }),
    );
  }

  async updateOne({
    id,
    updateViewFilterGroupInput,
    workspaceId,
    authContext,
  }: {
    id: string;
    workspaceId: string;
    updateViewFilterGroupInput: UpdateViewFilterGroupInput;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewFilterGroupDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const { flatViewFilterGroupMaps: existingFlatViewFilterGroupMaps } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterGroupMaps'],
          authContext,
        },
      );

    const optimisticallyUpdatedFlatViewFilterGroup =
      fromUpdateViewFilterGroupInputToFlatViewFilterGroupToUpdateOrThrow({
        flatViewFilterGroupMaps: existingFlatViewFilterGroupMaps,
        updateViewFilterGroupInput: { id, ...updateViewFilterGroupInput },
      });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewFilterGroup: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: [optimisticallyUpdatedFlatViewFilterGroup],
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
        'Multiple validation errors occurred while updating view filter group',
      );
    }

    const {
      flatViewFilterGroupMaps: recomputedExistingFlatViewFilterGroupMaps,
    } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterGroupMaps'],
          authContext,
        },
      );

    return fromFlatViewFilterGroupToViewFilterGroupDto(
      findFlatEntityByUniversalIdentifierOrThrow({
        universalIdentifier:
          optimisticallyUpdatedFlatViewFilterGroup.universalIdentifier,
        flatEntityMaps: recomputedExistingFlatViewFilterGroupMaps,
      }),
    );
  }

  async deleteOne({
    deleteViewFilterGroupInput,
    workspaceId,
    authContext,
  }: {
    deleteViewFilterGroupInput: DeleteViewFilterGroupInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewFilterGroupDTO> {
    return this.destroyOne({
      authContext,
      destroyViewFilterGroupInput: deleteViewFilterGroupInput,
      workspaceId,
    });
  }

  async destroyOne({
    destroyViewFilterGroupInput,
    workspaceId,
    authContext,
  }: {
    destroyViewFilterGroupInput: DestroyViewFilterGroupInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewFilterGroupDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const { flatViewFilterGroupMaps: existingFlatViewFilterGroupMaps } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterGroupMaps'],
          authContext,
        },
      );

    const existingViewFilterGroupToDelete =
      fromDestroyViewFilterGroupInputToFlatViewFilterGroupOrThrow({
        destroyViewFilterGroupInput,
        flatViewFilterGroupMaps: existingFlatViewFilterGroupMaps,
      });

    const existingFlatViewFilterGroup =
      findFlatEntityByUniversalIdentifierOrThrow({
        universalIdentifier:
          existingViewFilterGroupToDelete.universalIdentifier,
        flatEntityMaps: existingFlatViewFilterGroupMaps,
      });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewFilterGroup: {
              flatEntityToCreate: [],
              flatEntityToDelete: [existingViewFilterGroupToDelete],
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
        'Multiple validation errors occurred while destroying view filter group',
      );
    }

    return fromFlatViewFilterGroupToViewFilterGroupDto(
      existingFlatViewFilterGroup,
    );
  }

  async findByWorkspaceId({
    workspaceId,
  }: {
    workspaceId: string;
  }): Promise<ViewFilterGroupDTO[]> {
    const flatViewFilterGroups =
      await this.findManyFlatViewFilterGroupsVisibleToCaller({
        workspaceId,
      });

    return flatViewFilterGroups.map(
      fromFlatViewFilterGroupToViewFilterGroupDto,
    );
  }

  async findByViewId({
    workspaceId,
    viewId,
  }: {
    workspaceId: string;
    viewId: string;
  }): Promise<ViewFilterGroupDTO[]> {
    const flatViewFilterGroups =
      await this.findManyFlatViewFilterGroupsVisibleToCaller({
        workspaceId,
        viewId,
      });

    return flatViewFilterGroups.map(
      fromFlatViewFilterGroupToViewFilterGroupDto,
    );
  }

  private async findManyFlatViewFilterGroupsVisibleToCaller({
    workspaceId,
    viewId,
  }: {
    workspaceId: string;
    viewId?: string;
  }): Promise<FlatViewFilterGroup[]> {
    if (!isDefined(viewId)) {
      const { flatViewFilterGroupMaps } =
        await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
          {
            workspaceId,
            flatMapsKeys: ['flatViewFilterGroupMaps'],
          },
        );

      return sortByPositionInViewFilterGroup(
        Object.values(flatViewFilterGroupMaps.byUniversalIdentifier).filter(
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
    const { flatViewFilterGroupMaps } =
      await this.flatEntityMapsVisibleToCallerService.findFlatEntityMapsByIdsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterGroupMaps'],
          flatEntityIds: Object.values(flatViewMaps.byUniversalIdentifier)
            .filter(isDefined)
            .flatMap(({ viewFilterGroupIds }) => viewFilterGroupIds),
        },
      );

    return sortByPositionInViewFilterGroup(
      Object.values(flatViewFilterGroupMaps.byUniversalIdentifier).filter(
        isDefined,
      ),
    );
  }

  async findByIdOrThrow({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<ViewFilterGroupDTO> {
    const { flatViewFilterGroupMaps } =
      await this.flatEntityMapsVisibleToCallerService.findFlatEntityMapsByIdsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterGroupMaps'],
          flatEntityIds: [id],
        },
      );
    const flatViewFilterGroup = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: id,
      flatEntityMaps: flatViewFilterGroupMaps,
    });

    if (!isDefined(flatViewFilterGroup)) {
      throw new ViewFilterGroupException(
        generateViewFilterGroupExceptionMessage(
          ViewFilterGroupExceptionMessageKey.VIEW_FILTER_GROUP_NOT_FOUND,
          id,
        ),
        ViewFilterGroupExceptionCode.VIEW_FILTER_GROUP_NOT_FOUND,
        {
          userFriendlyMessage:
            generateViewFilterGroupUserFriendlyExceptionMessage(
              ViewFilterGroupExceptionMessageKey.VIEW_FILTER_GROUP_NOT_FOUND,
            ),
        },
      );
    }

    return fromFlatViewFilterGroupToViewFilterGroupDto(flatViewFilterGroup);
  }
}
