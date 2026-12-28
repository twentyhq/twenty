import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';
import { v4, v7 } from 'uuid';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getUserWorkspaceIdFromAuthContext } from 'src/engine/core-modules/auth/utils/get-user-workspace-id-from-auth-context.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isFlatTriggerExpired } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-expired.util';
import { type ConversationTriggerSchedule } from 'src/engine/metadata-modules/trigger/types/conversation-trigger-schedule.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@Injectable()
export class ConversationTriggerService {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {}

  async findOwnConversationTriggers({
    workspaceId,
    inboxThreadId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    inboxThreadId: string;
    userWorkspaceId: string;
  }): Promise<FlatTrigger[]> {
    const { flatTriggerMaps } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['flatTriggerMaps'],
    );

    return Object.values(flatTriggerMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter(
        (flatTrigger) =>
          flatTrigger.inboxThreadId === inboxThreadId &&
          flatTrigger.createdByUserWorkspaceId === userWorkspaceId &&
          !isFlatTriggerExpired(flatTrigger),
      );
  }

  async createConversationTrigger({
    workspaceId,
    inboxThreadId,
    schedule: { type, settings, expiresAt },
    instructions,
    applicationId,
    authContext,
  }: {
    workspaceId: string;
    inboxThreadId: string;
    schedule: ConversationTriggerSchedule;
    instructions: string;
    applicationId: string | null;
    authContext: WorkspaceAuthContext;
  }): Promise<FlatTrigger> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const createdAt = new Date().toISOString();
    const flatTrigger: FlatTrigger = {
      id: v7(),
      universalIdentifier: v4(),
      workspaceId,
      applicationId: workspaceCustomFlatApplication.id,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      type,
      settings,
      universalSettings: settings,
      isActive: true,
      logicFunctionId: null,
      logicFunctionUniversalIdentifier: null,
      agentId: null,
      agentUniversalIdentifier: null,
      workflowId: null,
      workflowUniversalIdentifier: null,
      inboxThreadId,
      targetSettings: { instructions, applicationId },
      expiresAt: expiresAt?.toISOString() ?? null,
      isPrivate: true,
      createdByUserWorkspaceId:
        getUserWorkspaceIdFromAuthContext(authContext) ?? null,
      createdAt,
      updatedAt: createdAt,
    };

    await this.runTriggerOperationOrThrow({
      workspaceId,
      flatTriggersToCreate: [flatTrigger],
      authContext,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    });

    return flatTrigger;
  }

  async deleteOwnConversationTrigger({
    triggerId,
    workspaceId,
    inboxThreadId,
    userWorkspaceId,
    authContext,
  }: {
    triggerId: string;
    workspaceId: string;
    inboxThreadId: string;
    userWorkspaceId: string;
    authContext: WorkspaceAuthContext;
  }): Promise<boolean> {
    const flatTrigger = (
      await this.findOwnConversationTriggers({
        workspaceId,
        inboxThreadId,
        userWorkspaceId,
      })
    ).find(({ id }) => id === triggerId);

    if (!isDefined(flatTrigger)) {
      return false;
    }

    await this.deleteConversationTriggers({
      workspaceId,
      flatTriggers: [flatTrigger],
      authContext,
    });

    return true;
  }

  async deleteConversationTriggers({
    workspaceId,
    flatTriggers,
    authContext,
  }: {
    workspaceId: string;
    flatTriggers: FlatTrigger[];
    authContext: WorkspaceAuthContext;
  }): Promise<void> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    await this.runTriggerOperationOrThrow({
      workspaceId,
      flatTriggersToDelete: flatTriggers,
      authContext,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    });
  }

  private async runTriggerOperationOrThrow({
    workspaceId,
    flatTriggersToCreate = [],
    flatTriggersToDelete = [],
    authContext,
    applicationUniversalIdentifier,
  }: {
    workspaceId: string;
    flatTriggersToCreate?: FlatTrigger[];
    flatTriggersToDelete?: FlatTrigger[];
    authContext: WorkspaceAuthContext;
    applicationUniversalIdentifier: string;
  }): Promise<void> {
    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            trigger: {
              flatEntityToCreate: flatTriggersToCreate,
              flatEntityToDelete: flatTriggersToDelete,
              flatEntityToUpdate: [],
            },
          },
          workspaceId,
          isSystemBuild: false,
          authContext,
          applicationUniversalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Validation errors occurred while changing the triggers of a conversation',
      );
    }
  }
}
