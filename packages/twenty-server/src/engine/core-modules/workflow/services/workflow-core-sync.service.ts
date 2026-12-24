import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import {
  CoreWorkflowMetadataException,
  CoreWorkflowMetadataExceptionCode,
} from 'src/engine/core-modules/workflow/exceptions/core-workflow-metadata.exception';
import { type AllFlatEntityOperationByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatRoleTargetFromForeignKey } from 'src/engine/metadata-modules/flat-role-target/utils/find-flat-role-target-from-foreign-key.util';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

const CORE_WORKFLOW_DELETION_LOCK_TTL_MS = 30_000;
const CORE_WORKFLOW_DELETION_LOCK_RETRY_INTERVAL_MS = 100;

@Injectable()
export class WorkflowCoreSyncService {
  constructor(
    @InjectWorkspaceScopedRepository(WorkflowEntity)
    private readonly coreWorkflowRepository: WorkspaceScopedRepository<WorkflowEntity>,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly applicationService: ApplicationService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly cacheLockService: CacheLockService,
  ) {}

  private async runCoreWorkflowMigration({
    workspaceId,
    failureMessage,
    operations,
    applicationUniversalIdentifier,
  }: {
    workspaceId: string;
    failureMessage: string;
    operations: AllFlatEntityOperationByMetadataName;
    applicationUniversalIdentifier?: string;
  }): Promise<void> {
    const universalIdentifier =
      applicationUniversalIdentifier ??
      (
        await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
          { workspaceId },
        )
      ).workspaceCustomFlatApplication.universalIdentifier;

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: operations,
          workspaceId,
          isSystemBuild: false,
          applicationUniversalIdentifier: universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        failureMessage,
      );
    }
  }

  async deleteFromCore(
    workspaceId: string,
    coreWorkflowIds: string[],
  ): Promise<void> {
    if (coreWorkflowIds.length === 0) {
      return;
    }

    await this.cacheLockService.withLock(
      () => this.deleteFromCoreUnderLock(workspaceId, coreWorkflowIds),
      `core-workflow-deletion:${workspaceId}`,
      {
        ttl: CORE_WORKFLOW_DELETION_LOCK_TTL_MS,
        maxRetries:
          CORE_WORKFLOW_DELETION_LOCK_TTL_MS /
          CORE_WORKFLOW_DELETION_LOCK_RETRY_INTERVAL_MS,
        ms: CORE_WORKFLOW_DELETION_LOCK_RETRY_INTERVAL_MS,
      },
    );
  }

  private async deleteFromCoreUnderLock(
    workspaceId: string,
    coreWorkflowIds: string[],
  ): Promise<void> {
    const persistedCoreWorkflowIds = (
      await this.coreWorkflowRepository.find(workspaceId, {
        where: { id: In(coreWorkflowIds) },
        select: { id: true },
      })
    ).map(({ id }) => id);

    if (persistedCoreWorkflowIds.length === 0) {
      return;
    }

    const { flatWorkflowMaps, flatNavigationMenuItemMaps, flatRoleTargetMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatWorkflowMaps',
            'flatNavigationMenuItemMaps',
            'flatRoleTargetMaps',
          ],
        },
      );

    const resolvedFlatWorkflows = persistedCoreWorkflowIds.map(
      (coreWorkflowId) =>
        findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: coreWorkflowId,
          flatEntityMaps: flatWorkflowMaps,
        }),
    );

    const unresolvedCoreWorkflowIds = persistedCoreWorkflowIds.filter(
      (_, index) => !isDefined(resolvedFlatWorkflows[index]),
    );

    // still persisted but missing from the maps means a stale cache, so fail rather than orphan it
    if (unresolvedCoreWorkflowIds.length > 0) {
      throw new CoreWorkflowMetadataException(
        `Core workflows ${unresolvedCoreWorkflowIds.join(', ')} are persisted but missing from the flat entity maps`,
        CoreWorkflowMetadataExceptionCode.WORKFLOW_NOT_FOUND,
      );
    }

    const flatWorkflowsToDelete = resolvedFlatWorkflows.filter(isDefined);

    const flatNavigationMenuItemsToDelete = flatWorkflowsToDelete.flatMap(
      (flatWorkflow) =>
        findManyFlatEntityByIdInFlatEntityMaps({
          flatEntityIds: flatWorkflow.navigationMenuItemIds,
          flatEntityMaps: flatNavigationMenuItemMaps,
        }),
    );

    const flatRoleTargetsToDelete = flatWorkflowsToDelete
      .map((flatWorkflow) =>
        findFlatRoleTargetFromForeignKey({
          flatRoleTargetMaps,
          targetMetadataForeignKey: 'workflowId',
          targetId: flatWorkflow.id,
        }),
      )
      .filter(isDefined);

    await this.runCoreWorkflowMigration({
      workspaceId,
      failureMessage:
        'Multiple validation errors occurred while deleting workflows',
      operations: {
        workflow: {
          flatEntityToCreate: [],
          flatEntityToDelete: flatWorkflowsToDelete,
          flatEntityToUpdate: [],
        },
        navigationMenuItem: {
          flatEntityToCreate: [],
          flatEntityToDelete: flatNavigationMenuItemsToDelete,
          flatEntityToUpdate: [],
        },
        roleTarget: {
          flatEntityToCreate: [],
          flatEntityToDelete: flatRoleTargetsToDelete,
          flatEntityToUpdate: [],
        },
      },
    });
  }
}
