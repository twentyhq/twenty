import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';
import isEqual from 'lodash.isequal';
import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import {
  WorkflowVersionEntity,
  WorkflowVersionStatus as CoreWorkflowVersionStatus,
} from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { PostgresAdvisoryLockService } from 'src/database/typeorm/postgres-advisory-lock.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { CoreWorkflowAccessService } from 'src/engine/core-modules/workflow/services/core-workflow-access.service';
import { CoreWorkflowStepConnectionInputService } from 'src/engine/core-modules/workflow/services/core-workflow-step-connection-input.service';
import { type AllFlatEntityOperationByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { CoreWorkflowTriggerService } from 'src/engine/core-modules/workflow/services/core-workflow-trigger.service';
import { ensureWorkflowStepsTipTapSchemaVersion } from 'src/engine/core-modules/workflow/utils/ensure-workflow-steps-tiptap-schema-version.util';
import { getCoreWorkflowVersionEditLockKey } from 'src/engine/core-modules/workflow/utils/get-core-workflow-version-edit-lock-key.util';
import {
  WorkflowQueryValidationException,
  WorkflowQueryValidationExceptionCode,
} from 'src/modules/workflow/common/exceptions/workflow-query-validation.exception';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { WorkflowSchemaWorkspaceService } from 'src/modules/workflow/workflow-builder/workflow-schema/workflow-schema.workspace-service';
import { assertWorkflowVersionIsNotMalformedOrThrow } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/assert-workflow-version-is-not-malformed-or-throw.util';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

export type CoreWorkflowVersionContent = {
  trigger: WorkflowTrigger | null;
  steps: WorkflowAction[] | null;
};

export type ValidatedDraftCoreWorkflowVersion = CoreWorkflowVersionContent & {
  coreWorkflowVersion: WorkflowVersionEntity;
};

export class CoreWorkflowVersionPostCommitError extends Error {
  constructor(readonly cause: unknown) {
    super(
      'Workflow version content was committed, but cache invalidation failed',
    );
    this.name = 'CoreWorkflowVersionPostCommitError';
  }
}

@Injectable()
export class CoreWorkflowVersionWriteService {
  constructor(
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    @InjectWorkspaceScopedRepository(WorkflowVersionEntity)
    private readonly coreWorkflowVersionRepository: WorkspaceScopedRepository<WorkflowVersionEntity>,
    private readonly coreWorkflowTriggerService: CoreWorkflowTriggerService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly applicationService: ApplicationService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly coreWorkflowAccessService: CoreWorkflowAccessService,
    private readonly workflowMetadataReadService: WorkflowMetadataReadService,
    private readonly postgresAdvisoryLockService: PostgresAdvisoryLockService,
    private readonly workflowSchemaWorkspaceService: WorkflowSchemaWorkspaceService,
    private readonly coreWorkflowStepConnectionInputService: CoreWorkflowStepConnectionInputService,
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

  async getValidatedDraftCoreWorkflowVersion({
    workspaceId,
    coreWorkflowVersionId,
  }: {
    workspaceId: string;
    coreWorkflowVersionId: string;
  }): Promise<ValidatedDraftCoreWorkflowVersion> {
    const { coreWorkflowVersion } =
      await this.coreWorkflowAccessService.findEditableCoreWorkflowVersionOrThrow(
        { workspaceId, coreWorkflowVersionId },
      );

    if (coreWorkflowVersion.status !== CoreWorkflowVersionStatus.DRAFT) {
      throw new WorkflowQueryValidationException(
        `Core workflow version '${coreWorkflowVersionId}' is not a draft`,
        WorkflowQueryValidationExceptionCode.FORBIDDEN,
        {
          userFriendlyMessage: msg`Workflow version is not a draft`,
        },
      );
    }

    return {
      coreWorkflowVersion,
      trigger: coreWorkflowVersion.triggers?.[0] ?? null,
      steps: coreWorkflowVersion.steps,
    };
  }

  async writeContent({
    workspaceId,
    coreWorkflowVersionId,
    expectedVersion,
    trigger,
    steps: callerSteps,
    requesterUserWorkspaceId = null,
    isCopyOfSavedSteps = false,
  }: {
    workspaceId: string;
    coreWorkflowVersionId: string;
    expectedVersion: Pick<WorkflowVersionEntity, 'triggers' | 'steps'>;
    trigger: WorkflowTrigger | null;
    steps: WorkflowAction[] | null;
    requesterUserWorkspaceId?: string | null;
    // Steps copied from a saved version keep the connections approved when they were saved
    isCopyOfSavedSteps?: boolean;
  }): Promise<CoreWorkflowVersionContent> {
    const tipTapVersionedSteps =
      ensureWorkflowStepsTipTapSchemaVersion(callerSteps);

    const versionedSteps = isCopyOfSavedSteps
      ? tipTapVersionedSteps
      : await this.coreWorkflowStepConnectionInputService.approveConnectionInputsOrThrow(
          {
            workspaceId,
            previousSteps: expectedVersion.steps ?? null,
            steps: tipTapVersionedSteps,
            requesterUserWorkspaceId,
          },
        );

    await this.assertContentIsNotMalformed({
      workspaceId,
      coreWorkflowVersionId,
      trigger,
      steps: versionedSteps,
    });

    const steps =
      await this.workflowSchemaWorkspaceService.enrichStepsOutputSchema({
        trigger,
        steps: versionedSteps,
        workspaceId,
      });

    // the runner cannot compare previous content inside its UPDATE, so concurrent draft edits serialize on this lock
    await this.withCoreWorkflowVersionEditLock(
      coreWorkflowVersionId,
      async () => {
        const persistedVersion =
          await this.coreWorkflowVersionRepository.findOne(workspaceId, {
            where: { id: coreWorkflowVersionId },
            select: { id: true, triggers: true, steps: true, status: true },
          });

        if (
          !isDefined(persistedVersion) ||
          persistedVersion.status !== CoreWorkflowVersionStatus.DRAFT ||
          !isEqual(
            persistedVersion.triggers ?? null,
            expectedVersion.triggers ?? null,
          ) ||
          !isEqual(
            persistedVersion.steps ?? null,
            expectedVersion.steps ?? null,
          )
        ) {
          throw new WorkflowQueryValidationException(
            `Core workflow version '${coreWorkflowVersionId}' changed during this edit`,
            WorkflowQueryValidationExceptionCode.FORBIDDEN,
            {
              userFriendlyMessage: msg`Workflow version changed, please reload and retry`,
            },
          );
        }

        const { flatWorkflowVersionMaps } =
          await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
            { workspaceId, flatMapsKeys: ['flatWorkflowVersionMaps'] },
          );

        const flatWorkflowVersion = findFlatEntityByIdInFlatEntityMapsOrThrow({
          flatEntityId: coreWorkflowVersionId,
          flatEntityMaps: flatWorkflowVersionMaps,
        });

        await this.runCoreWorkflowMigration({
          workspaceId,
          failureMessage:
            'Multiple validation errors occurred while writing workflow version content',
          operations: {
            workflowVersion: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: [
                {
                  ...flatWorkflowVersion,
                  triggers: isDefined(trigger) ? [trigger] : null,
                  steps,
                },
              ],
            },
          },
        });

        if (isDefined(flatWorkflowVersion.coreWorkflowId)) {
          await this.coreDataSource.query(
            `UPDATE core."workflow" SET "updatedAt" = now() WHERE "workspaceId" = $1 AND "id" = $2`,
            [workspaceId, flatWorkflowVersion.coreWorkflowId],
          );

          await this.flatEntityMapsCacheService.invalidateFlatEntityMaps({
            workspaceId,
            flatMapsKeys: ['flatWorkflowMaps'],
          });
        }
      },
    );

    try {
      await this.coreWorkflowTriggerService.invalidateAutomatedTriggerMaps(
        workspaceId,
      );
    } catch (error) {
      throw new CoreWorkflowVersionPostCommitError(error);
    }

    return { trigger, steps };
  }

  private async withCoreWorkflowVersionEditLock<T>(
    coreWorkflowVersionId: string,
    run: () => Promise<T>,
  ): Promise<T> {
    const lockResult = await this.postgresAdvisoryLockService.tryWithLock(
      getCoreWorkflowVersionEditLockKey(coreWorkflowVersionId),
      run,
    );

    if (!lockResult.acquired) {
      throw new WorkflowQueryValidationException(
        `Core workflow version '${coreWorkflowVersionId}' is being edited concurrently`,
        WorkflowQueryValidationExceptionCode.FORBIDDEN,
        {
          userFriendlyMessage: msg`Workflow version changed, please reload and retry`,
        },
      );
    }

    return lockResult.value;
  }

  async createDraftCoreWorkflowVersion({
    workspaceId,
    coreWorkflowUniversalIdentifier,
    workspaceWorkflowId,
    trigger,
    steps: callerSteps,
  }: {
    workspaceId: string;
    coreWorkflowUniversalIdentifier: string;
    workspaceWorkflowId: string | null;
    trigger: WorkflowTrigger | null;
    steps: WorkflowAction[] | null;
  }): Promise<{ coreWorkflowVersionId: string }> {
    const versionedSteps = ensureWorkflowStepsTipTapSchemaVersion(callerSteps);

    await this.assertContentIsNotMalformed({
      workspaceId,
      coreWorkflowVersionId: 'new draft',
      trigger,
      steps: versionedSteps,
    });

    const steps =
      await this.workflowSchemaWorkspaceService.enrichStepsOutputSchema({
        trigger,
        steps: versionedSteps,
        workspaceId,
      });

    const coreWorkflowVersionId = uuidv4();

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const createdAt = new Date().toISOString();

    await this.runCoreWorkflowMigration({
      workspaceId,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      failureMessage:
        'Multiple validation errors occurred while creating workflow version draft',
      operations: {
        workflowVersion: {
          flatEntityToCreate: [
            {
              id: coreWorkflowVersionId,
              universalIdentifier: uuidv4(),
              workflowId: workspaceWorkflowId,
              coreWorkflowUniversalIdentifier,
              triggers: isDefined(trigger) ? [trigger] : null,
              steps: steps ?? null,
              status: CoreWorkflowVersionStatus.DRAFT,
              isSystemSideEffect: false,
              applicationUniversalIdentifier:
                workspaceCustomFlatApplication.universalIdentifier,
              createdAt,
              updatedAt: createdAt,
            },
          ],
          flatEntityToDelete: [],
          flatEntityToUpdate: [],
        },
      },
    });

    await this.coreWorkflowTriggerService.invalidateAutomatedTriggerMaps(
      workspaceId,
    );

    return { coreWorkflowVersionId };
  }

  private async assertContentIsNotMalformed({
    workspaceId,
    coreWorkflowVersionId,
    trigger,
    steps,
  }: {
    workspaceId: string;
    coreWorkflowVersionId: string;
    trigger: WorkflowTrigger | null;
    steps: WorkflowAction[] | null;
  }): Promise<void> {
    const {
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      objectIdByNameSingular,
    } = await this.workflowMetadataReadService.getFlatEntityMaps(workspaceId);

    try {
      assertWorkflowVersionIsNotMalformedOrThrow({
        trigger,
        steps,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        objectIdByNameSingular,
      });
    } catch (error) {
      throw new WorkflowQueryValidationException(
        `Refusing malformed content write on core workflow version '${coreWorkflowVersionId}': ${error instanceof Error ? error.message : String(error)}`,
        WorkflowQueryValidationExceptionCode.FORBIDDEN,
        {
          userFriendlyMessage: msg`This change would corrupt the workflow, it was not saved`,
        },
      );
    }
  }
}
