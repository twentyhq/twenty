import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { splitEntitiesByRemovalStrategy } from 'src/engine/metadata-modules/flat-entity/utils/split-entities-by-removal-strategy.util';
import { collectViewFilterGroupDescendants } from 'src/engine/metadata-modules/flat-view-filter-group/utils/collect-view-filter-group-descendants.util';
import { isSameViewChild } from 'src/engine/metadata-modules/flat-view/utils/is-same-view-child.util';
import { reuseRemovedFlatEntities } from 'src/engine/metadata-modules/overrides/utils/reuse-removed-flat-entities.util';
import { findActiveFlatEntityById } from 'src/engine/metadata-modules/overrides/utils/find-active-flat-entity-by-id.util';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { type FlatViewFilterGroup } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group.type';
import { findManyFlatViewChildrenVisibleToCaller } from 'src/engine/metadata-modules/flat-view/utils/find-many-flat-view-children-visible-to-caller.util';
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
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';

@Injectable()
export class ViewFilterGroupService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly applicationService: ApplicationService,
    private readonly metadataVisibilityService: MetadataVisibilityService,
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
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewMaps', 'flatViewFilterGroupMaps'],
        },
      );

    const flatViewFilterGroupToCreate =
      fromCreateViewFilterGroupInputToFlatViewFilterGroupToCreate({
        createViewFilterGroupInput,
        flatApplication: workspaceCustomFlatApplication,
        flatViewMaps: existingFlatViewMaps,
        flatViewFilterGroupMaps: existingFlatViewFilterGroupMaps,
      });

    const { flatEntitiesToCreate, flatEntitiesToReactivate } =
      reuseRemovedFlatEntities({
        metadataName: 'viewFilterGroup',
        flatEntitiesToCreate: [flatViewFilterGroupToCreate],
        flatEntityMaps: existingFlatViewFilterGroupMaps,
        isSameElement: isSameViewChild,
        workspaceCustomApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
      });

    const buildAndRunResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewFilterGroup: {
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

    if (buildAndRunResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        buildAndRunResult,
        'Multiple validation errors occurred while creating view filter group',
      );
    }

    const {
      flatViewFilterGroupMaps: recomputedExistingFlatViewFilterGroupMaps,
    } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterGroupMaps'],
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
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterGroupMaps'],
        },
      );

    const optimisticallyUpdatedFlatViewFilterGroup =
      fromUpdateViewFilterGroupInputToFlatViewFilterGroupToUpdateOrThrow({
        callerApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        workspaceCustomApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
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
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterGroupMaps'],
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

    const {
      flatViewFilterGroupMaps: existingFlatViewFilterGroupMaps,
      flatViewFilterMaps,
    } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterGroupMaps', 'flatViewFilterMaps'],
        },
      );

    const existingFlatViewFilterGroup =
      fromDestroyViewFilterGroupInputToFlatViewFilterGroupOrThrow({
        destroyViewFilterGroupInput,
        flatViewFilterGroupMaps: existingFlatViewFilterGroupMaps,
      });

    const { childViewFilterGroups, viewFilters } =
      collectViewFilterGroupDescendants({
        viewFilterGroupId: existingFlatViewFilterGroup.id,
        flatViewFilterGroups: Object.values(
          existingFlatViewFilterGroupMaps.byUniversalIdentifier,
        ).filter(isDefined),
        flatViewFilters: Object.values(
          flatViewFilterMaps.byUniversalIdentifier,
        ).filter(isDefined),
      });

    const workspaceCustomApplicationUniversalIdentifier =
      workspaceCustomFlatApplication.universalIdentifier;
    const now = new Date().toISOString();
    const viewFilterGroupRemoval = splitEntitiesByRemovalStrategy({
      metadataName: 'viewFilterGroup',
      entitiesToRemove: [existingFlatViewFilterGroup, ...childViewFilterGroups],
      workspaceCustomApplicationUniversalIdentifier,
      now,
    });
    const viewFilterRemoval = splitEntitiesByRemovalStrategy({
      metadataName: 'viewFilter',
      entitiesToRemove: viewFilters,
      workspaceCustomApplicationUniversalIdentifier,
      now,
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewFilterGroup: {
              flatEntityToCreate: [],
              flatEntityToDelete: viewFilterGroupRemoval.toHardDelete,
              flatEntityToUpdate: viewFilterGroupRemoval.toDeactivate,
            },
            viewFilter: {
              flatEntityToCreate: [],
              flatEntityToDelete: viewFilterRemoval.toHardDelete,
              flatEntityToUpdate: viewFilterRemoval.toDeactivate,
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
    const { flatViewFilterGroupMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterGroupMaps'],
        },
      );
    const visibleFlatViewById =
      await this.metadataVisibilityService.findVisibleFlatViewById(workspaceId);

    return sortByPositionInViewFilterGroup(
      findManyFlatViewChildrenVisibleToCaller({
        visibleFlatViewById,
        flatViewChildMaps: flatViewFilterGroupMaps,
        flatViewChildIdsKey: 'viewFilterGroupIds',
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
  }): Promise<ViewFilterGroupDTO> {
    const { flatViewFilterGroupMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterGroupMaps'],
        },
      );
    const visibleFlatViewById =
      await this.metadataVisibilityService.findVisibleFlatViewById(workspaceId);
    const flatViewFilterGroup = findActiveFlatEntityById({
      metadataName: 'viewFilterGroup',
      flatEntityId: id,
      flatEntityMaps: flatViewFilterGroupMaps,
    });

    if (
      !isDefined(flatViewFilterGroup) ||
      !visibleFlatViewById.has(flatViewFilterGroup.viewId)
    ) {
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
