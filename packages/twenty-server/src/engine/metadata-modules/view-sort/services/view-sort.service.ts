import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { FlatEntityMapsVisibleToCallerService } from 'src/engine/permissions/metadata-permissions/services/flat-entity-maps-visible-to-caller.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { sortViewSortsByCreation } from 'src/engine/metadata-modules/flat-view/utils/sort-view-sorts-by-creation.util';
import { fromCreateViewSortInputToFlatViewSortToCreate } from 'src/engine/metadata-modules/flat-view-sort/utils/from-create-view-sort-input-to-flat-view-sort-to-create.util';
import { fromDestroyViewSortInputToFlatViewSortOrThrow } from 'src/engine/metadata-modules/flat-view-sort/utils/from-destroy-view-sort-input-to-flat-view-sort-or-throw.util';
import { fromUpdateViewSortInputToFlatViewSortToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-sort/utils/from-update-view-sort-input-to-flat-view-sort-to-update-or-throw.util';
import {
  ViewSortException,
  ViewSortExceptionCode,
  ViewSortExceptionMessageKey,
  generateViewSortExceptionMessage,
  generateViewSortUserFriendlyExceptionMessage,
} from 'src/engine/metadata-modules/view-sort/exceptions/view-sort.exception';
import { CreateViewSortInput } from 'src/engine/metadata-modules/view-sort/dtos/inputs/create-view-sort.input';
import { DeleteViewSortInput } from 'src/engine/metadata-modules/view-sort/dtos/inputs/delete-view-sort.input';
import { DestroyViewSortInput } from 'src/engine/metadata-modules/view-sort/dtos/inputs/destroy-view-sort.input';
import { UpdateViewSortInput } from 'src/engine/metadata-modules/view-sort/dtos/inputs/update-view-sort.input';
import { ViewSortDTO } from 'src/engine/metadata-modules/view-sort/dtos/view-sort.dto';
import { fromFlatViewSortToViewSortDto } from 'src/engine/metadata-modules/view-sort/utils/from-flat-view-sort-to-view-sort-dto.util';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@Injectable()
export class ViewSortService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly flatEntityMapsVisibleToCallerService: FlatEntityMapsVisibleToCallerService,
    private readonly applicationService: ApplicationService,
  ) {}

  async createOne({
    createViewSortInput,
    workspaceId,
    authContext,
  }: {
    createViewSortInput: CreateViewSortInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewSortDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const { flatFieldMetadataMaps, flatViewMaps } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatFieldMetadataMaps', 'flatViewMaps'],
          authContext,
        },
      );

    const flatViewSortToCreate = fromCreateViewSortInputToFlatViewSortToCreate({
      createViewSortInput,
      flatApplication: workspaceCustomFlatApplication,
      flatFieldMetadataMaps,
      flatViewMaps,
    });

    const buildAndRunResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewSort: {
              flatEntityToCreate: [flatViewSortToCreate],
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
        'Multiple validation errors occurred while creating view sort',
      );
    }

    const { flatViewSortMaps: recomputedExistingFlatViewSortMaps } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewSortMaps'],
          authContext,
        },
      );

    return fromFlatViewSortToViewSortDto(
      findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: flatViewSortToCreate.id,
        flatEntityMaps: recomputedExistingFlatViewSortMaps,
      }),
    );
  }

  async updateOne({
    updateViewSortInput,
    workspaceId,
    authContext,
  }: {
    workspaceId: string;
    updateViewSortInput: UpdateViewSortInput;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewSortDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const {
      flatViewSortMaps: existingFlatViewSortMaps,
      flatFieldMetadataMaps,
    } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewSortMaps', 'flatFieldMetadataMaps'],
          authContext,
        },
      );

    const optimisticallyUpdatedFlatViewSort =
      fromUpdateViewSortInputToFlatViewSortToUpdateOrThrow({
        flatViewSortMaps: existingFlatViewSortMaps,
        flatFieldMetadataMaps,
        updateViewSortInput,
      });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewSort: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: [optimisticallyUpdatedFlatViewSort],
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
        'Multiple validation errors occurred while updating view sort',
      );
    }

    const { flatViewSortMaps: recomputedExistingFlatViewSortMaps } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewSortMaps'],
          authContext,
        },
      );

    return fromFlatViewSortToViewSortDto(
      findFlatEntityByUniversalIdentifierOrThrow({
        universalIdentifier:
          optimisticallyUpdatedFlatViewSort.universalIdentifier,
        flatEntityMaps: recomputedExistingFlatViewSortMaps,
      }),
    );
  }

  async deleteOne({
    deleteViewSortInput,
    workspaceId,
    authContext,
  }: {
    deleteViewSortInput: DeleteViewSortInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewSortDTO> {
    return this.destroyOne({
      authContext,
      destroyViewSortInput: deleteViewSortInput,
      workspaceId,
    });
  }

  async destroyOne({
    destroyViewSortInput,
    workspaceId,
    authContext,
  }: {
    destroyViewSortInput: DestroyViewSortInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewSortDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const { flatViewSortMaps: existingFlatViewSortMaps } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewSortMaps'],
          authContext,
        },
      );

    const existingViewSortToDelete =
      fromDestroyViewSortInputToFlatViewSortOrThrow({
        destroyViewSortInput,
        flatViewSortMaps: existingFlatViewSortMaps,
      });

    const existingFlatViewSort = findFlatEntityByUniversalIdentifierOrThrow({
      universalIdentifier: existingViewSortToDelete.universalIdentifier,
      flatEntityMaps: existingFlatViewSortMaps,
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewSort: {
              flatEntityToCreate: [],
              flatEntityToDelete: [existingViewSortToDelete],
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
        'Multiple validation errors occurred while destroying view sort',
      );
    }

    return fromFlatViewSortToViewSortDto(existingFlatViewSort);
  }

  async findByWorkspaceId({
    workspaceId,
  }: {
    workspaceId: string;
  }): Promise<ViewSortDTO[]> {
    return this.findManyVisibleToCaller({ workspaceId });
  }

  async findByViewId({
    workspaceId,
    viewId,
  }: {
    workspaceId: string;
    viewId: string;
  }): Promise<ViewSortDTO[]> {
    return this.findManyVisibleToCaller({ workspaceId, viewId });
  }

  private async findManyVisibleToCaller({
    workspaceId,
    viewId,
  }: {
    workspaceId: string;
    viewId?: string;
  }): Promise<ViewSortDTO[]> {
    if (!isDefined(viewId)) {
      const { flatViewSortMaps } =
        await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
          {
            workspaceId,
            flatMapsKeys: ['flatViewSortMaps'],
          },
        );

      return sortViewSortsByCreation(
        Object.values(flatViewSortMaps.byUniversalIdentifier)
          .filter(isDefined)
          .map(fromFlatViewSortToViewSortDto),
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
    const { flatViewSortMaps } =
      await this.flatEntityMapsVisibleToCallerService.findFlatEntityMapsByIdsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewSortMaps'],
          flatEntityIds: Object.values(flatViewMaps.byUniversalIdentifier)
            .filter(isDefined)
            .flatMap(({ viewSortIds }) => viewSortIds),
        },
      );

    return sortViewSortsByCreation(
      Object.values(flatViewSortMaps.byUniversalIdentifier)
        .filter(isDefined)
        .map(fromFlatViewSortToViewSortDto),
    );
  }

  async findByIdOrThrow({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<ViewSortDTO> {
    const { flatViewSortMaps } =
      await this.flatEntityMapsVisibleToCallerService.findFlatEntityMapsByIdsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewSortMaps'],
          flatEntityIds: [id],
        },
      );
    const flatViewSort = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: id,
      flatEntityMaps: flatViewSortMaps,
    });

    if (!isDefined(flatViewSort)) {
      throw new ViewSortException(
        generateViewSortExceptionMessage(
          ViewSortExceptionMessageKey.VIEW_SORT_NOT_FOUND,
          id,
        ),
        ViewSortExceptionCode.VIEW_SORT_NOT_FOUND,
        {
          userFriendlyMessage: generateViewSortUserFriendlyExceptionMessage(
            ViewSortExceptionMessageKey.VIEW_SORT_NOT_FOUND,
          ),
        },
      );
    }

    return fromFlatViewSortToViewSortDto(flatViewSort);
  }
}
