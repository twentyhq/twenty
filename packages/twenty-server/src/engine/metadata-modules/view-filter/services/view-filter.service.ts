import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { FlatEntityMapsVisibleToCallerService } from 'src/engine/permissions/metadata-permissions/services/flat-entity-maps-visible-to-caller.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { sortByPositionInViewFilterGroup } from 'src/engine/metadata-modules/flat-view/utils/sort-by-position-in-view-filter-group.util';
import { fromCreateViewFilterInputToFlatViewFilterToCreate } from 'src/engine/metadata-modules/flat-view-filter/utils/from-create-view-filter-input-to-flat-view-filter-to-create.util';
import { fromDestroyViewFilterInputToFlatViewFilterOrThrow } from 'src/engine/metadata-modules/flat-view-filter/utils/from-destroy-view-filter-input-to-flat-view-filter-or-throw.util';
import { fromUpdateViewFilterInputToFlatViewFilterToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-filter/utils/from-update-view-filter-input-to-flat-view-filter-to-update-or-throw.util';
import { type MetadataCursorPage } from 'src/engine/metadata-modules/pagination/types/metadata-cursor-page.type';
import { type MetadataCursorPagination } from 'src/engine/metadata-modules/pagination/types/metadata-cursor-pagination.type';
import { paginateMetadataOrderedItems } from 'src/engine/metadata-modules/pagination/utils/paginate-metadata-ordered-items.util';
import {
  ViewFilterException,
  ViewFilterExceptionCode,
  ViewFilterExceptionMessageKey,
  generateViewFilterExceptionMessage,
  generateViewFilterUserFriendlyExceptionMessage,
} from 'src/engine/metadata-modules/view-filter/exceptions/view-filter.exception';
import { CreateViewFilterInput } from 'src/engine/metadata-modules/view-filter/dtos/inputs/create-view-filter.input';
import { DeleteViewFilterInput } from 'src/engine/metadata-modules/view-filter/dtos/inputs/delete-view-filter.input';
import { DestroyViewFilterInput } from 'src/engine/metadata-modules/view-filter/dtos/inputs/destroy-view-filter.input';
import { UpdateViewFilterInput } from 'src/engine/metadata-modules/view-filter/dtos/inputs/update-view-filter.input';
import { ViewFilterDTO } from 'src/engine/metadata-modules/view-filter/dtos/view-filter.dto';
import { fromFlatViewFilterToViewFilterDto } from 'src/engine/metadata-modules/view-filter/utils/from-flat-view-filter-to-view-filter-dto.util';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@Injectable()
export class ViewFilterService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly flatEntityMapsVisibleToCallerService: FlatEntityMapsVisibleToCallerService,
    private readonly applicationService: ApplicationService,
  ) {}

  async createOne({
    createViewFilterInput,
    workspaceId,
    authContext,
  }: {
    createViewFilterInput: CreateViewFilterInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewFilterDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const { flatFieldMetadataMaps, flatViewMaps, flatViewFilterGroupMaps } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: [
            'flatFieldMetadataMaps',
            'flatViewMaps',
            'flatViewFilterGroupMaps',
          ],
          authContext,
        },
      );

    const flatViewFilterToCreate =
      fromCreateViewFilterInputToFlatViewFilterToCreate({
        createViewFilterInput,
        flatApplication: workspaceCustomFlatApplication,
        flatFieldMetadataMaps,
        flatViewMaps,
        flatViewFilterGroupMaps,
      });

    const buildAndRunResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewFilter: {
              flatEntityToCreate: [flatViewFilterToCreate],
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
        'Multiple validation errors occurred while creating view filter',
      );
    }

    const { flatViewFilterMaps: recomputedExistingFlatViewFilterMaps } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterMaps'],
          authContext,
        },
      );

    return fromFlatViewFilterToViewFilterDto(
      findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: flatViewFilterToCreate.id,
        flatEntityMaps: recomputedExistingFlatViewFilterMaps,
      }),
    );
  }

  async updateOne({
    updateViewFilterInput,
    workspaceId,
    authContext,
  }: {
    workspaceId: string;
    updateViewFilterInput: UpdateViewFilterInput;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewFilterDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const {
      flatViewFilterMaps: existingFlatViewFilterMaps,
      flatFieldMetadataMaps: existingFlatFieldMetadataMaps,
      flatViewFilterGroupMaps: existingFlatViewFilterGroupMaps,
    } = await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
      {
        workspaceId,
        flatMapsKeys: [
          'flatViewFilterMaps',
          'flatFieldMetadataMaps',
          'flatViewFilterGroupMaps',
        ],
        authContext,
      },
    );

    const optimisticallyUpdatedFlatViewFilter =
      fromUpdateViewFilterInputToFlatViewFilterToUpdateOrThrow({
        flatViewFilterMaps: existingFlatViewFilterMaps,
        updateViewFilterInput,
        flatFieldMetadataMaps: existingFlatFieldMetadataMaps,
        flatViewFilterGroupMaps: existingFlatViewFilterGroupMaps,
      });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewFilter: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: [optimisticallyUpdatedFlatViewFilter],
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
        'Multiple validation errors occurred while updating view filter',
      );
    }

    const { flatViewFilterMaps: recomputedExistingFlatViewFilterMaps } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterMaps'],
          authContext,
        },
      );

    return fromFlatViewFilterToViewFilterDto(
      findFlatEntityByUniversalIdentifierOrThrow({
        universalIdentifier:
          optimisticallyUpdatedFlatViewFilter.universalIdentifier,
        flatEntityMaps: recomputedExistingFlatViewFilterMaps,
      }),
    );
  }

  async deleteOne({
    deleteViewFilterInput,
    workspaceId,
    authContext,
  }: {
    deleteViewFilterInput: DeleteViewFilterInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewFilterDTO> {
    return this.destroyOne({
      authContext,
      destroyViewFilterInput: deleteViewFilterInput,
      workspaceId,
    });
  }

  async destroyOne({
    destroyViewFilterInput,
    workspaceId,
    authContext,
  }: {
    destroyViewFilterInput: DestroyViewFilterInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewFilterDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const { flatViewFilterMaps: existingFlatViewFilterMaps } =
      await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterMaps'],
          authContext,
        },
      );

    const existingViewFilterToDelete =
      fromDestroyViewFilterInputToFlatViewFilterOrThrow({
        destroyViewFilterInput,
        flatViewFilterMaps: existingFlatViewFilterMaps,
      });

    const existingFlatViewFilter = findFlatEntityByUniversalIdentifierOrThrow({
      universalIdentifier: existingViewFilterToDelete.universalIdentifier,
      flatEntityMaps: existingFlatViewFilterMaps,
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            viewFilter: {
              flatEntityToCreate: [],
              flatEntityToDelete: [existingViewFilterToDelete],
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
        'Multiple validation errors occurred while destroying view filter',
      );
    }

    return fromFlatViewFilterToViewFilterDto(existingFlatViewFilter);
  }

  async findByWorkspaceId({
    workspaceId,
  }: {
    workspaceId: string;
  }): Promise<ViewFilterDTO[]> {
    const flatViewFilters = await this.findManyFlatViewFiltersVisibleToCaller({
      workspaceId,
    });

    return flatViewFilters.map(fromFlatViewFilterToViewFilterDto);
  }

  async findManyPaginated({
    workspaceId,
    viewId,
    pagination,
  }: {
    workspaceId: string;
    viewId?: string;
    pagination: MetadataCursorPagination;
  }): Promise<MetadataCursorPage<ViewFilterDTO> & { totalCount: number }> {
    const flatViewFilters = await this.findManyFlatViewFiltersVisibleToCaller({
      workspaceId,
      viewId,
    });
    const page = paginateMetadataOrderedItems({
      items: flatViewFilters,
      pagination,
    });

    return {
      ...page,
      items: page.items.map(fromFlatViewFilterToViewFilterDto),
      totalCount: flatViewFilters.length,
    };
  }

  async findByViewId({
    workspaceId,
    viewId,
  }: {
    workspaceId: string;
    viewId: string;
  }): Promise<ViewFilterDTO[]> {
    const flatViewFilters = await this.findManyFlatViewFiltersVisibleToCaller({
      workspaceId,
      viewId,
    });

    return flatViewFilters.map(fromFlatViewFilterToViewFilterDto);
  }

  private async findManyFlatViewFiltersVisibleToCaller({
    workspaceId,
    viewId,
  }: {
    workspaceId: string;
    viewId?: string;
  }): Promise<FlatViewFilter[]> {
    if (!isDefined(viewId)) {
      const { flatViewFilterMaps } =
        await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
          {
            workspaceId,
            flatMapsKeys: ['flatViewFilterMaps'],
          },
        );

      return sortByPositionInViewFilterGroup(
        Object.values(flatViewFilterMaps.byUniversalIdentifier).filter(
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
    const { flatViewFilterMaps } =
      await this.flatEntityMapsVisibleToCallerService.findFlatEntityMapsByIdsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterMaps'],
          flatEntityIds: Object.values(flatViewMaps.byUniversalIdentifier)
            .filter(isDefined)
            .flatMap(({ viewFilterIds }) => viewFilterIds),
        },
      );

    return sortByPositionInViewFilterGroup(
      Object.values(flatViewFilterMaps.byUniversalIdentifier).filter(isDefined),
    );
  }

  async findByIdOrThrow({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<ViewFilterDTO> {
    const { flatViewFilterMaps } =
      await this.flatEntityMapsVisibleToCallerService.findFlatEntityMapsByIdsVisibleToCaller(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterMaps'],
          flatEntityIds: [id],
        },
      );
    const flatViewFilter = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: id,
      flatEntityMaps: flatViewFilterMaps,
    });

    if (!isDefined(flatViewFilter)) {
      throw new ViewFilterException(
        generateViewFilterExceptionMessage(
          ViewFilterExceptionMessageKey.VIEW_FILTER_NOT_FOUND,
          id,
        ),
        ViewFilterExceptionCode.VIEW_FILTER_NOT_FOUND,
        {
          userFriendlyMessage: generateViewFilterUserFriendlyExceptionMessage(
            ViewFilterExceptionMessageKey.VIEW_FILTER_NOT_FOUND,
          ),
        },
      );
    }

    return fromFlatViewFilterToViewFilterDto(flatViewFilter);
  }
}
