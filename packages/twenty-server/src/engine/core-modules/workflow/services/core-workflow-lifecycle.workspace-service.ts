import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { PostgresAdvisoryLockService } from 'src/database/typeorm/postgres-advisory-lock.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type AllFlatEntityOperationByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

import { msg } from '@lingui/core/macro';
import { CommandMenuItemAvailabilityType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';
import { DataSource } from 'typeorm';

import {
  WorkflowVersionEntity,
  WorkflowVersionStatus as CoreWorkflowVersionStatus,
} from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { type WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import { CoreWorkflowAccessService } from 'src/engine/core-modules/workflow/services/core-workflow-access.service';
import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { CoreWorkflowRunIdentityService } from 'src/engine/core-modules/workflow/services/core-workflow-run-identity.service';
import { buildCoreWorkflowNotFoundException } from 'src/engine/core-modules/workflow/utils/build-core-workflow-not-found-exception.util';
import { getCoreWorkflowVersionEditLockKey } from 'src/engine/core-modules/workflow/utils/get-core-workflow-version-edit-lock-key.util';
import { CommandMenuItemService } from 'src/engine/metadata-modules/command-menu-item/command-menu-item.service';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { buildPermissionFlagDeniedException } from 'src/engine/guards/utils/build-permission-flag-denied-exception.util';
import { EventTriggerAccessService } from 'src/engine/metadata-modules/event-metadata/services/event-trigger-access.service';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { WorkflowVersionValidationWorkspaceService } from 'src/modules/workflow/workflow-builder/workflow-validation/workflow-version-validation.workspace-service';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import {
  WorkflowTriggerException,
  WorkflowTriggerExceptionCode,
} from 'src/modules/workflow/workflow-trigger/exceptions/workflow-trigger.exception';
import {
  type WorkflowManualTrigger,
  WorkflowTriggerType,
  type WorkflowTrigger,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { assertVersionStatusIsActivableOrThrow } from 'src/modules/workflow/workflow-trigger/utils/assert-version-status-is-activable-or-throw.util';
import { getWorkflowCommandMenuItemLabel } from 'src/modules/workflow/workflow-trigger/utils/get-workflow-command-menu-item-label.util';

type ResolvedCoreVersion = {
  coreWorkflowVersion: WorkflowVersionEntity;
  coreWorkflow: WorkflowEntity;
  trigger: WorkflowTrigger | null;
  steps: WorkflowAction[] | null;
};

@Injectable()
export class CoreWorkflowLifecycleWorkspaceService {
  private readonly logger = new Logger(
    CoreWorkflowLifecycleWorkspaceService.name,
  );

  constructor(
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    private readonly postgresAdvisoryLockService: PostgresAdvisoryLockService,
    private readonly coreWorkflowAccessService: CoreWorkflowAccessService,
    private readonly coreWorkflowRunIdentityService: CoreWorkflowRunIdentityService,
    private readonly workflowMetadataReadService: WorkflowMetadataReadService,
    private readonly workflowVersionValidationWorkspaceService: WorkflowVersionValidationWorkspaceService,
    private readonly commandMenuItemService: CommandMenuItemService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly applicationService: ApplicationService,
    private readonly eventTriggerAccessService: EventTriggerAccessService,
  ) {}

  async validateCoreWorkflowVersion({
    workspaceId,
    coreWorkflowVersionId,
  }: {
    workspaceId: string;
    coreWorkflowVersionId: string;
  }): Promise<WorkflowValidationIssue[]> {
    const loaded =
      await this.coreWorkflowAccessService.findReadableCoreWorkflowVersion({
        workspaceId,
        coreWorkflowVersionId,
      });

    if (!isDefined(loaded)) {
      throw new WorkflowTriggerException(
        `Core workflow version '${coreWorkflowVersionId}' not found`,
        WorkflowTriggerExceptionCode.INVALID_WORKFLOW_VERSION,
        {
          userFriendlyMessage: msg`Workflow version not found`,
        },
      );
    }

    const { coreWorkflowVersion, coreWorkflow } = loaded;

    if (!isDefined(coreWorkflow)) {
      throw new WorkflowTriggerException(
        `Core workflow version '${coreWorkflowVersionId}' is not linked to a core workflow`,
        WorkflowTriggerExceptionCode.INVALID_WORKFLOW_VERSION,
        {
          userFriendlyMessage: msg`Workflow version is not correctly linked, please retry later`,
        },
      );
    }

    return this.workflowVersionValidationWorkspaceService.validate({
      workspaceId,
      applicationId: coreWorkflow.applicationId,
      trigger: coreWorkflowVersion.triggers?.[0] ?? null,
      steps: coreWorkflowVersion.steps,
    });
  }

  async activateCoreWorkflowVersion({
    workspaceId,
    coreWorkflowVersionId,
  }: {
    workspaceId: string;
    coreWorkflowVersionId: string;
  }): Promise<boolean> {
    const resolved = await this.resolveCoreVersionWithWorkflowOrThrow({
      workspaceId,
      coreWorkflowVersionId,
    });

    const { coreWorkflowVersion, coreWorkflow, trigger, steps } = resolved;

    await this.workflowVersionValidationWorkspaceService.assertWorkflowVersionIsActivableOrThrow(
      {
        workspaceId,
        applicationId: coreWorkflow.applicationId,
        trigger,
        steps,
      },
    );

    if (
      trigger?.type === WorkflowTriggerType.APP_EVENT &&
      !(await this.eventTriggerAccessService.canListenToEvent({
        eventUniversalIdentifier: trigger.settings.eventUniversalIdentifier,
        authContext: workspaceAuthContextStorage.getStore(),
      }))
    ) {
      throw buildPermissionFlagDeniedException();
    }

    const runAs =
      trigger?.type === WorkflowTriggerType.MANUAL
        ? undefined
        : await this.coreWorkflowRunIdentityService.findIdentityHeldByCallerOrThrow(
            { workspaceId, coreWorkflowId: coreWorkflow.id },
          );

    assertVersionStatusIsActivableOrThrow({
      status: coreWorkflowVersion.status,
      isLastPublishedVersion:
        coreWorkflow.lastPublishedCoreWorkflowVersionId ===
        coreWorkflowVersion.id,
    });

    await this.withCoreWorkflowLifecycleLock({
      coreWorkflowId: coreWorkflow.id,
      coreWorkflowVersionId: coreWorkflowVersion.id,
      run: async () => {
        const unchangedVersion = await this.coreDataSource.query(
          `SELECT id FROM core."workflowVersion" WHERE id = $1 AND "workspaceId" = $2
           AND status = $3 AND triggers IS NOT DISTINCT FROM $4::jsonb AND steps IS NOT DISTINCT FROM $5::jsonb`,
          [
            coreWorkflowVersion.id,
            workspaceId,
            coreWorkflowVersion.status,
            JSON.stringify(coreWorkflowVersion.triggers),
            JSON.stringify(coreWorkflowVersion.steps),
          ],
        );

        if (unchangedVersion.length !== 1) {
          throw new WorkflowTriggerException(
            'Workflow version changed during activation',
            WorkflowTriggerExceptionCode.INVALID_INPUT,
            {
              userFriendlyMessage: msg`Workflow version changed, please reload and retry`,
            },
          );
        }

        const [lockedCoreWorkflow] = await this.coreDataSource.query(
          `SELECT "lastPublishedCoreWorkflowVersionId",
                  "runAs" IS NOT DISTINCT FROM $3::jsonb AS "isRunAsUnchanged"
             FROM core."workflow" WHERE "id" = $1 AND "workspaceId" = $2`,
          [
            coreWorkflow.id,
            workspaceId,
            isDefined(coreWorkflow.runAs)
              ? JSON.stringify(coreWorkflow.runAs)
              : null,
          ],
        );

        if (isDefined(runAs) && lockedCoreWorkflow?.isRunAsUnchanged !== true) {
          throw new WorkflowTriggerException(
            'Who the workflow runs as changed during activation',
            WorkflowTriggerExceptionCode.INVALID_INPUT,
            {
              userFriendlyMessage: msg`Who this workflow runs as changed, please reload and retry`,
            },
          );
        }

        const activeVersions = await this.coreDataSource.query(
          `SELECT id FROM core."workflowVersion" WHERE "coreWorkflowId" = $1 AND "workspaceId" = $2 AND status = 'ACTIVE'`,
          [coreWorkflow.id, workspaceId],
        );

        if (
          activeVersions.length > 1 ||
          activeVersions[0]?.id === coreWorkflowVersion.id
        ) {
          throw new WorkflowTriggerException(
            'Cannot have more than one active workflow version',
            WorkflowTriggerExceptionCode.FORBIDDEN,
            {
              userFriendlyMessage: msg`Cannot have more than one active workflow version`,
            },
          );
        }

        const previousCoreWorkflowVersionId =
          typeof activeVersions[0]?.id === 'string'
            ? activeVersions[0].id
            : typeof lockedCoreWorkflow?.lastPublishedCoreWorkflowVersionId ===
                  'string' &&
                lockedCoreWorkflow.lastPublishedCoreWorkflowVersionId !==
                  coreWorkflowVersion.id
              ? lockedCoreWorkflow.lastPublishedCoreWorkflowVersionId
              : null;

        const previous = isDefined(previousCoreWorkflowVersionId)
          ? await this.resolveCoreVersionWithWorkflowOrThrow({
              workspaceId,
              coreWorkflowVersionId: previousCoreWorkflowVersionId,
            })
          : undefined;

        const statusByCoreWorkflowVersionId = new Map<
          string,
          CoreWorkflowVersionStatus
        >();

        if (isDefined(previous)) {
          statusByCoreWorkflowVersionId.set(
            previous.coreWorkflowVersion.id,
            CoreWorkflowVersionStatus.ARCHIVED,
          );
        }

        statusByCoreWorkflowVersionId.set(
          coreWorkflowVersion.id,
          CoreWorkflowVersionStatus.ACTIVE,
        );

        await this.applyCoreVersionStatuses({
          workspaceId,
          statusByCoreWorkflowVersionId,
          coreWorkflowUpdate: {
            coreWorkflowId: coreWorkflow.id,
            lastPublishedCoreWorkflowVersionId: coreWorkflowVersion.id,
            runAs,
          },
        });

        if (isDefined(previous)) {
          await this.deleteCommandMenuItem({
            workspaceId,
            resolved: previous,
          });
        }

        await this.createOrUpdateCommandMenuItem({
          workspaceId,
          resolved,
        });
      },
    });

    return true;
  }

  async deactivateCoreWorkflowVersion({
    workspaceId,
    coreWorkflowVersionId,
  }: {
    workspaceId: string;
    coreWorkflowVersionId: string;
  }): Promise<boolean> {
    const resolved = await this.resolveCoreVersionWithWorkflowOrThrow({
      workspaceId,
      coreWorkflowVersionId,
    });

    if (
      resolved.coreWorkflowVersion.status !== CoreWorkflowVersionStatus.ACTIVE
    ) {
      return true;
    }

    await this.withCoreWorkflowLifecycleLock({
      coreWorkflowId: resolved.coreWorkflow.id,
      coreWorkflowVersionId: resolved.coreWorkflowVersion.id,
      run: async () => {
        const activeVersion = await this.coreDataSource.query(
          `SELECT id FROM core."workflowVersion" WHERE id = $1 AND "workspaceId" = $2 AND status = 'ACTIVE'`,
          [resolved.coreWorkflowVersion.id, workspaceId],
        );

        if (activeVersion.length !== 1) {
          return;
        }

        await this.applyCoreVersionStatuses({
          workspaceId,
          statusByCoreWorkflowVersionId: new Map([
            [
              resolved.coreWorkflowVersion.id,
              CoreWorkflowVersionStatus.DEACTIVATED,
            ],
          ]),
        });

        await this.deleteCommandMenuItem({ workspaceId, resolved });
      },
    });

    return true;
  }

  private async resolveCoreVersionWithWorkflowOrThrow({
    workspaceId,
    coreWorkflowVersionId,
  }: {
    workspaceId: string;
    coreWorkflowVersionId: string;
  }): Promise<ResolvedCoreVersion> {
    const { coreWorkflowVersion, coreWorkflow } =
      await this.coreWorkflowAccessService.findEditableCoreWorkflowVersionOrThrow(
        { workspaceId, coreWorkflowVersionId },
      );

    if (!isDefined(coreWorkflowVersion.coreWorkflowId)) {
      throw new WorkflowTriggerException(
        `Core workflow version '${coreWorkflowVersionId}' is not linked to a core workflow`,
        WorkflowTriggerExceptionCode.INVALID_WORKFLOW_VERSION,
        {
          userFriendlyMessage: msg`Workflow version is not correctly linked, please retry later`,
        },
      );
    }

    if (!isDefined(coreWorkflow)) {
      throw buildCoreWorkflowNotFoundException(
        coreWorkflowVersion.coreWorkflowId,
      );
    }

    return {
      coreWorkflowVersion,
      coreWorkflow,
      trigger: coreWorkflowVersion.triggers?.[0] ?? null,
      steps: coreWorkflowVersion.steps,
    };
  }

  private async withCoreWorkflowLifecycleLock<T>({
    coreWorkflowId,
    coreWorkflowVersionId,
    run,
  }: {
    coreWorkflowId: string;
    coreWorkflowVersionId: string;
    run: () => Promise<T>;
  }): Promise<T> {
    const buildLockBusyException = () =>
      new WorkflowTriggerException(
        `Core workflow '${coreWorkflowId}' is being updated concurrently`,
        WorkflowTriggerExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`Workflow is being updated, please retry`,
        },
      );

    const workflowLockResult =
      await this.postgresAdvisoryLockService.tryWithLock(
        `core-workflow-lifecycle-${coreWorkflowId}`,
        () =>
          this.postgresAdvisoryLockService.tryWithLock(
            getCoreWorkflowVersionEditLockKey(coreWorkflowVersionId),
            run,
          ),
      );

    if (!workflowLockResult.acquired) {
      throw buildLockBusyException();
    }

    const versionLockResult = workflowLockResult.value;

    if (!versionLockResult.acquired) {
      throw buildLockBusyException();
    }

    return versionLockResult.value;
  }

  private async applyCoreVersionStatuses({
    workspaceId,
    statusByCoreWorkflowVersionId,
    coreWorkflowUpdate,
  }: {
    workspaceId: string;
    statusByCoreWorkflowVersionId: Map<string, CoreWorkflowVersionStatus>;
    coreWorkflowUpdate?: {
      coreWorkflowId: string;
      lastPublishedCoreWorkflowVersionId: string | null;
      runAs?: RunIdentity;
    };
  }): Promise<void> {
    const { flatWorkflowVersionMaps, flatWorkflowMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatWorkflowVersionMaps', 'flatWorkflowMaps'],
        },
      );

    const flatWorkflowVersionsToUpdate = [
      ...statusByCoreWorkflowVersionId.entries(),
    ].map(([coreWorkflowVersionId, status]) => ({
      ...findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: coreWorkflowVersionId,
        flatEntityMaps: flatWorkflowVersionMaps,
      }),
      status,
    }));

    const flatWorkflowsToUpdate = isDefined(coreWorkflowUpdate)
      ? [
          {
            ...findFlatEntityByIdInFlatEntityMapsOrThrow({
              flatEntityId: coreWorkflowUpdate.coreWorkflowId,
              flatEntityMaps: flatWorkflowMaps,
            }),
            lastPublishedCoreWorkflowVersionId:
              coreWorkflowUpdate.lastPublishedCoreWorkflowVersionId,
            ...(isDefined(coreWorkflowUpdate.runAs)
              ? { runAs: coreWorkflowUpdate.runAs }
              : {}),
          },
        ]
      : [];

    await this.runCoreWorkflowMigration({
      workspaceId,
      failureMessage:
        'Multiple validation errors occurred while writing workflow version status',
      operations: {
        workflowVersion: {
          flatEntityToCreate: [],
          flatEntityToDelete: [],
          flatEntityToUpdate: flatWorkflowVersionsToUpdate,
        },
        ...(flatWorkflowsToUpdate.length > 0
          ? {
              workflow: {
                flatEntityToCreate: [],
                flatEntityToDelete: [],
                flatEntityToUpdate: flatWorkflowsToUpdate,
              },
            }
          : {}),
      },
    });
  }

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

  private async createOrUpdateCommandMenuItem({
    workspaceId,
    resolved,
  }: {
    workspaceId: string;
    resolved: ResolvedCoreVersion;
  }): Promise<void> {
    const { trigger } = resolved;

    if (!isDefined(trigger) || trigger.type !== WorkflowTriggerType.MANUAL) {
      return;
    }

    const { availabilityType, availabilityObjectMetadataId } =
      await this.resolveManualTriggerAvailability({ trigger, workspaceId });

    const label = getWorkflowCommandMenuItemLabel({
      name: resolved.coreWorkflow.name,
    });

    const existingCommandMenuItem =
      await this.commandMenuItemService.findByCoreWorkflowVersionId(
        resolved.coreWorkflowVersion.id,
        workspaceId,
      );

    if (isDefined(existingCommandMenuItem)) {
      await this.commandMenuItemService.update(
        {
          id: existingCommandMenuItem.id,
          label,
          shortLabel: label,
          icon: trigger.settings.icon,
          isPinned: trigger.settings.isPinned,
          availabilityType,
          availabilityObjectMetadataId,
        },
        workspaceId,
      );

      // Deactivation hides an engine-managed command behind an override instead of deleting it
      if (!existingCommandMenuItem.isActive) {
        await this.commandMenuItemService.activate(
          existingCommandMenuItem.id,
          workspaceId,
        );
      }
    } else {
      await this.commandMenuItemService.create(
        {
          coreWorkflowVersionId: resolved.coreWorkflowVersion.id,
          engineComponentKey: EngineComponentKey.TRIGGER_WORKFLOW_VERSION,
          label,
          shortLabel: label,
          icon: trigger.settings.icon,
          isPinned: trigger.settings.isPinned,
          availabilityType,
          availabilityObjectMetadataId,
          conditionalAvailability:
            trigger.settings.conditionalAvailability ?? null,
        },
        workspaceId,
      );
    }
  }

  private async deleteCommandMenuItem({
    workspaceId,
    resolved,
  }: {
    workspaceId: string;
    resolved: ResolvedCoreVersion;
  }): Promise<void> {
    const { trigger } = resolved;

    if (!isDefined(trigger) || trigger.type !== WorkflowTriggerType.MANUAL) {
      return;
    }

    const existingCommandMenuItem =
      await this.commandMenuItemService.findByCoreWorkflowVersionId(
        resolved.coreWorkflowVersion.id,
        workspaceId,
      );

    if (isDefined(existingCommandMenuItem)) {
      await this.commandMenuItemService.delete(
        existingCommandMenuItem.id,
        workspaceId,
      );
    }
  }

  private async resolveManualTriggerAvailability({
    trigger,
    workspaceId,
  }: {
    trigger: WorkflowManualTrigger;
    workspaceId: string;
  }): Promise<{
    availabilityType: CommandMenuItemAvailabilityType;
    availabilityObjectMetadataId: string | undefined;
  }> {
    const availability = trigger.settings.availability;

    let availabilityType = CommandMenuItemAvailabilityType.GLOBAL;
    let availabilityObjectMetadataId: string | undefined;

    if (isDefined(availability)) {
      switch (availability.type) {
        case 'GLOBAL':
          availabilityType = CommandMenuItemAvailabilityType.GLOBAL;
          break;
        case 'SINGLE_RECORD':
        case 'BULK_RECORDS': {
          availabilityType = CommandMenuItemAvailabilityType.RECORD_SELECTION;

          const { objectIdByNameSingular } =
            await this.workflowMetadataReadService.getFlatEntityMaps(
              workspaceId,
            );

          const objectId =
            objectIdByNameSingular[availability.objectNameSingular];

          if (!isDefined(objectId)) {
            throw new WorkflowTriggerException(
              `Object metadata not found for object: ${availability.objectNameSingular}`,
              WorkflowTriggerExceptionCode.INVALID_WORKFLOW_VERSION,
            );
          }

          availabilityObjectMetadataId = objectId;
          break;
        }
      }
    }

    return { availabilityType, availabilityObjectMetadataId };
  }
}
