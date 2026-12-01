import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { fromCreatePageLayoutFilterInputToFlatPageLayoutFilterToCreate } from 'src/engine/metadata-modules/flat-page-layout-filter/utils/from-create-page-layout-filter-input-to-flat-page-layout-filter-to-create.util';
import { fromDestroyPageLayoutFilterInputToFlatPageLayoutFilterOrThrow } from 'src/engine/metadata-modules/flat-page-layout-filter/utils/from-destroy-page-layout-filter-input-to-flat-page-layout-filter-or-throw.util';
import {
  fromUpdatePageLayoutFilterInputToFlatPageLayoutFilterToUpdateOrThrow,
  type UpdatePageLayoutFilterInputWithId,
} from 'src/engine/metadata-modules/flat-page-layout-filter/utils/from-update-page-layout-filter-input-to-flat-page-layout-filter-to-update-or-throw.util';
import { reconstructFlatPageLayoutFilters } from 'src/engine/metadata-modules/flat-page-layout-filter/utils/reconstruct-flat-page-layout-filters.util';
import { CreatePageLayoutFilterInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/create-page-layout-filter.input';
import { UpdatePageLayoutFilterInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/update-page-layout-filter.input';
import { type PageLayoutFilterDTO } from 'src/engine/metadata-modules/page-layout-filter/dtos/page-layout-filter.dto';
import {
  PageLayoutFilterException,
  PageLayoutFilterExceptionCode,
  PageLayoutFilterExceptionMessageKey,
  generatePageLayoutFilterExceptionMessage,
} from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { fromFlatPageLayoutFilterToPageLayoutFilterDto } from 'src/engine/metadata-modules/page-layout-filter/utils/from-flat-page-layout-filter-to-page-layout-filter-dto.util';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { DashboardSyncService } from 'src/modules/dashboard-sync/services/dashboard-sync.service';

@Injectable()
export class PageLayoutFilterService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly applicationService: ApplicationService,
    private readonly dashboardSyncService: DashboardSyncService,
  ) {}

  async findByPageLayoutId({
    workspaceId,
    pageLayoutId,
  }: {
    workspaceId: string;
    pageLayoutId: string;
  }): Promise<PageLayoutFilterDTO[]> {
    const { flatPageLayoutFilterMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatPageLayoutFilterMaps'],
        },
      );

    return reconstructFlatPageLayoutFilters({
      pageLayoutId,
      flatPageLayoutFilterMaps,
    }).map(fromFlatPageLayoutFilterToPageLayoutFilterDto);
  }

  async findByIdOrThrow({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<PageLayoutFilterDTO> {
    const { flatPageLayoutFilterMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatPageLayoutFilterMaps'],
        },
      );

    const flatPageLayoutFilter = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: id,
      flatEntityMaps: flatPageLayoutFilterMaps,
    });

    if (
      !isDefined(flatPageLayoutFilter) ||
      isDefined(flatPageLayoutFilter.deletedAt)
    ) {
      throw new PageLayoutFilterException(
        generatePageLayoutFilterExceptionMessage(
          PageLayoutFilterExceptionMessageKey.PAGE_LAYOUT_FILTER_NOT_FOUND,
          id,
        ),
        PageLayoutFilterExceptionCode.PAGE_LAYOUT_FILTER_NOT_FOUND,
      );
    }

    return fromFlatPageLayoutFilterToPageLayoutFilterDto(flatPageLayoutFilter);
  }

  async create({
    createPageLayoutFilterInput,
    workspaceId,
  }: {
    createPageLayoutFilterInput: CreatePageLayoutFilterInput;
    workspaceId: string;
  }): Promise<PageLayoutFilterDTO> {
    if (!isDefined(createPageLayoutFilterInput.label)) {
      throw new PageLayoutFilterException(
        generatePageLayoutFilterExceptionMessage(
          PageLayoutFilterExceptionMessageKey.LABEL_REQUIRED,
        ),
        PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
      );
    }

    if (!isDefined(createPageLayoutFilterInput.pageLayoutId)) {
      throw new PageLayoutFilterException(
        generatePageLayoutFilterExceptionMessage(
          PageLayoutFilterExceptionMessageKey.PAGE_LAYOUT_ID_REQUIRED,
        ),
        PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
      );
    }

    if (!isDefined(createPageLayoutFilterInput.fieldMetadataId)) {
      throw new PageLayoutFilterException(
        generatePageLayoutFilterExceptionMessage(
          PageLayoutFilterExceptionMessageKey.FIELD_METADATA_ID_REQUIRED,
        ),
        PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
      );
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const {
      flatPageLayoutMaps: existingFlatPageLayoutMaps,
      flatFieldMetadataMaps: existingFlatFieldMetadataMaps,
    } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatPageLayoutMaps', 'flatFieldMetadataMaps'],
        },
      );

    const flatPageLayoutFilterToCreate =
      fromCreatePageLayoutFilterInputToFlatPageLayoutFilterToCreate({
        createPageLayoutFilterInput,
        workspaceId,
        flatApplication: workspaceCustomFlatApplication,
        flatPageLayoutMaps: existingFlatPageLayoutMaps,
        flatFieldMetadataMaps: existingFlatFieldMetadataMaps,
      });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            pageLayoutFilter: {
              flatEntityToCreate: [flatPageLayoutFilterToCreate],
              flatEntityToDelete: [],
              flatEntityToUpdate: [],
            },
          },
          workspaceId,
          isSystemBuild: false,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while creating page layout filter',
      );
    }

    const { flatPageLayoutFilterMaps: recomputedFlatPageLayoutFilterMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatPageLayoutFilterMaps'],
        },
      );

    const createdFilter = findFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityId: flatPageLayoutFilterToCreate.id,
      flatEntityMaps: recomputedFlatPageLayoutFilterMaps,
    });

    await this.dashboardSyncService.updateLinkedDashboardsUpdatedAtByPageLayoutId(
      {
        pageLayoutId: createdFilter.pageLayoutId,
        workspaceId,
        updatedAt: new Date(createdFilter.updatedAt),
      },
    );

    return fromFlatPageLayoutFilterToPageLayoutFilterDto(createdFilter);
  }

  async update({
    id,
    workspaceId,
    updateData,
  }: {
    id: string;
    workspaceId: string;
    updateData: UpdatePageLayoutFilterInput;
  }): Promise<PageLayoutFilterDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const { flatPageLayoutFilterMaps: existingFlatPageLayoutFilterMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatPageLayoutFilterMaps'],
        },
      );

    const updatePageLayoutFilterInput: UpdatePageLayoutFilterInputWithId = {
      id,
      update: updateData,
    };

    const flatPageLayoutFilterToUpdate =
      fromUpdatePageLayoutFilterInputToFlatPageLayoutFilterToUpdateOrThrow({
        updatePageLayoutFilterInput,
        flatPageLayoutFilterMaps: existingFlatPageLayoutFilterMaps,
        callerApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        workspaceCustomApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
      });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            pageLayoutFilter: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: [flatPageLayoutFilterToUpdate],
            },
          },
          workspaceId,
          isSystemBuild: false,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while updating page layout filter',
      );
    }

    const { flatPageLayoutFilterMaps: recomputedFlatPageLayoutFilterMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatPageLayoutFilterMaps'],
        },
      );

    const updatedFilter = findFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityId: id,
      flatEntityMaps: recomputedFlatPageLayoutFilterMaps,
    });

    await this.dashboardSyncService.updateLinkedDashboardsUpdatedAtByPageLayoutId(
      {
        pageLayoutId: updatedFilter.pageLayoutId,
        workspaceId,
        updatedAt: new Date(updatedFilter.updatedAt),
      },
    );

    return fromFlatPageLayoutFilterToPageLayoutFilterDto(updatedFilter);
  }

  async destroy({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<boolean> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const { flatPageLayoutFilterMaps: existingFlatPageLayoutFilterMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatPageLayoutFilterMaps'],
        },
      );

    const flatPageLayoutFilterToDestroy =
      fromDestroyPageLayoutFilterInputToFlatPageLayoutFilterOrThrow({
        destroyPageLayoutFilterInput: { id },
        flatPageLayoutFilterMaps: existingFlatPageLayoutFilterMaps,
      });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            pageLayoutFilter: {
              flatEntityToCreate: [],
              flatEntityToDelete: [flatPageLayoutFilterToDestroy],
              flatEntityToUpdate: [],
            },
          },
          workspaceId,
          isSystemBuild: false,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while destroying page layout filter',
      );
    }

    await this.dashboardSyncService.updateLinkedDashboardsUpdatedAtByPageLayoutId(
      {
        pageLayoutId: flatPageLayoutFilterToDestroy.pageLayoutId,
        workspaceId,
        updatedAt: new Date(),
      },
    );

    return true;
  }
}
