import { Injectable } from '@nestjs/common';

import { type UniversalTriggerSettings } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v4, v7 } from 'uuid';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import {
  type UserWorkspaceAuthContext,
  type WorkspaceAuthContext,
} from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { FollowableAppEventService } from 'src/engine/metadata-modules/trigger/services/followable-app-event.service';
import { computeAppEventSettingsOrThrow } from 'src/engine/metadata-modules/trigger/utils/compute-app-event-settings-or-throw.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isFlatTriggerExpired } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-expired.util';
import { type ConversationTriggerSchedule } from 'src/engine/metadata-modules/trigger/types/conversation-trigger-schedule.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { fromUniversalTriggerSettingsToTriggerSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/trigger/services/utils/from-universal-trigger-settings-to-trigger-settings.util';
import { computeUniversalRecordEventSettingsOrThrow } from 'src/engine/metadata-modules/trigger/utils/compute-universal-record-event-settings-or-throw.util';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@Injectable()
export class ConversationTriggerService {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly followableAppEventService: FollowableAppEventService,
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
    schedule,
    instructions,
    applicationId,
    authContext,
  }: {
    workspaceId: string;
    inboxThreadId: string;
    schedule: ConversationTriggerSchedule;
    instructions: string;
    applicationId: string | null;
    authContext: UserWorkspaceAuthContext;
  }): Promise<FlatTrigger> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const { flatTriggerMaps, flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatTriggerMaps',
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ]);
    const universalSettings = await this.computeUniversalSettingsOrThrow({
      schedule,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      authContext,
    });
    const createdAt = new Date().toISOString();
    const flatTrigger: FlatTrigger = {
      id: v7(),
      universalIdentifier: v4(),
      workspaceId,
      applicationId: workspaceCustomFlatApplication.id,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      type: schedule.type,
      settings: fromUniversalTriggerSettingsToTriggerSettings({
        universalSettings,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      }),
      universalSettings,
      isActive: true,
      logicFunctionId: null,
      logicFunctionUniversalIdentifier: null,
      agentId: null,
      agentUniversalIdentifier: null,
      workflowId: null,
      workflowUniversalIdentifier: null,
      inboxThreadId,
      targetSettings: { instructions, applicationId },
      expiresAt: schedule.expiresAt?.toISOString() ?? null,
      isPrivate: true,
      createdByUserWorkspaceId: authContext.userWorkspaceId,
      createdAt,
      updatedAt: createdAt,
    };

    await this.runTriggerOperationOrThrow({
      workspaceId,
      flatTriggersToCreate: [flatTrigger],
      // An expired one is removed when it next fires, which may never come for a record event
      flatTriggersToDelete: Object.values(flatTriggerMaps.byUniversalIdentifier)
        .filter(isDefined)
        .filter(
          (existingFlatTrigger) =>
            isDefined(existingFlatTrigger.inboxThreadId) &&
            isFlatTriggerExpired(existingFlatTrigger),
        ),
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

  private async computeUniversalSettingsOrThrow({
    schedule,
    authContext,
    ...flatMaps
  }: {
    schedule: ConversationTriggerSchedule;
    authContext: UserWorkspaceAuthContext;
  } & Pick<
    AllFlatEntityMaps,
    'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
  >): Promise<UniversalTriggerSettings> {
    switch (schedule.type) {
      case 'DATABASE_EVENT':
        return computeUniversalRecordEventSettingsOrThrow({
          recordEvent: schedule.settings,
          ...flatMaps,
        });
      case 'APP_EVENT':
        return computeAppEventSettingsOrThrow({
          appEvent: schedule.settings,
          followableAppEvents:
            await this.followableAppEventService.findFollowableAppEvents({
              workspaceId: authContext.workspace.id,
              authContext,
              callingApplication: authContext.application,
            }),
          isConnectedAccountRequired: true,
        });
      default:
        return schedule.settings;
    }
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
