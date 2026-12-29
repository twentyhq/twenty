import { Injectable } from '@nestjs/common';

import { type TriggerTargetSettings } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v4, v7 } from 'uuid';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { getUserWorkspaceIdFromAuthContext } from 'src/engine/core-modules/auth/utils/get-user-workspace-id-from-auth-context.util';
import { ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { fromFlatTriggerToTriggerDto } from 'src/engine/metadata-modules/flat-trigger/utils/from-flat-trigger-to-trigger-dto.util';
import { fromTriggerSettingsToUniversalTriggerSettings } from 'src/engine/metadata-modules/flat-trigger/utils/from-trigger-settings-to-universal-trigger-settings.util';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';
import { type CreateTriggerInput } from 'src/engine/metadata-modules/trigger/dtos/create-trigger.input';
import { type TriggerDTO } from 'src/engine/metadata-modules/trigger/dtos/trigger.dto';
import { type UpdateTriggerInput } from 'src/engine/metadata-modules/trigger/dtos/update-trigger.input';
import { TriggerTargetAccessService } from 'src/engine/metadata-modules/trigger/services/trigger-target-access.service';
import {
  TriggerException,
  TriggerExceptionCode,
} from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type TriggerCaller } from 'src/engine/metadata-modules/trigger/types/trigger-caller.type';
import { type TriggerTargetIds } from 'src/engine/metadata-modules/trigger/types/trigger-target-ids.type';
import { type TriggerTarget } from 'src/engine/metadata-modules/trigger/types/trigger-target.type';
import { computeTriggerSettingsOrThrow } from 'src/engine/metadata-modules/trigger/utils/compute-trigger-settings-or-throw.util';
import { getTriggerTargetOrThrow } from 'src/engine/metadata-modules/trigger/utils/get-trigger-target-or-throw.util';
import { parseAgentTriggerTargetSettingsOrThrow } from 'src/engine/metadata-modules/trigger/utils/parse-agent-trigger-target-settings-or-throw.util';
import { throwInvalidTriggerInput } from 'src/engine/metadata-modules/trigger/utils/throw-invalid-trigger-input.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@Injectable()
export class TriggerService {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly connectedAccountMetadataService: ConnectedAccountMetadataService,
    private readonly triggerTargetAccessService: TriggerTargetAccessService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {}

  async findTriggersOfTarget({
    targetIds,
    caller,
  }: {
    targetIds: TriggerTargetIds;
    caller: TriggerCaller;
  }): Promise<TriggerDTO[]> {
    const target = getTriggerTargetOrThrow(targetIds);

    await this.triggerTargetAccessService.findAccessibleTargetOrThrow({
      target,
      operation: 'read',
      caller,
    });

    const { flatTriggerMaps, ...maps } = await this.loadMaps(
      caller.workspaceId,
    );

    return Object.values(flatTriggerMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter((flatTrigger) => flatTrigger[`${target.kind}Id`] === target.id)
      .sort((first, second) => first.createdAt.localeCompare(second.createdAt))
      .map((flatTrigger) =>
        fromFlatTriggerToTriggerDto({ flatTrigger, ...maps }),
      );
  }

  async createTrigger({
    input,
    caller,
  }: {
    input: CreateTriggerInput;
    caller: TriggerCaller;
  }): Promise<TriggerDTO> {
    const target = getTriggerTargetOrThrow(input);
    const accessibleTarget =
      await this.triggerTargetAccessService.findAccessibleTargetOrThrow({
        target,
        operation: 'update',
        caller,
      });
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId: caller.workspaceId },
      );

    this.assertIsOwnedByWorkspaceOrThrow({
      applicationId: accessibleTarget.applicationId,
      workspaceCustomApplicationId: workspaceCustomFlatApplication.id,
    });

    const { flatTriggerMaps: _flatTriggerMaps, ...maps } = await this.loadMaps(
      caller.workspaceId,
    );
    const settings = computeTriggerSettingsOrThrow({
      type: input.type,
      settings: input.settings,
      ...maps,
    });
    const createdAt = new Date().toISOString();
    const flatTrigger: FlatTrigger = {
      id: v7(),
      universalIdentifier: v4(),
      workspaceId: caller.workspaceId,
      applicationId: workspaceCustomFlatApplication.id,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      type: input.type,
      settings,
      universalSettings: fromTriggerSettingsToUniversalTriggerSettings({
        settings,
        objectMetadataUniversalIdentifierById:
          maps.flatObjectMetadataMaps.universalIdentifierById,
        fieldMetadataUniversalIdentifierById:
          maps.flatFieldMetadataMaps.universalIdentifierById,
      }),
      targetSettings: this.computeTargetSettingsOrThrow({
        target,
        targetSettings: input.targetSettings,
      }),
      isActive: input.isActive ?? true,
      logicFunctionId: target.kind === 'logicFunction' ? target.id : null,
      logicFunctionUniversalIdentifier:
        target.kind === 'logicFunction'
          ? accessibleTarget.universalIdentifier
          : null,
      agentId: target.kind === 'agent' ? target.id : null,
      agentUniversalIdentifier:
        target.kind === 'agent' ? accessibleTarget.universalIdentifier : null,
      workflowId: null,
      workflowUniversalIdentifier: null,
      inboxThreadId: null,
      expiresAt: null,
      isPrivate: false,
      createdByUserWorkspaceId: null,
      createdAt,
      updatedAt: createdAt,
    };

    await this.assertConnectedAccountIsUsableOrThrow({ flatTrigger, caller });
    await this.runTriggerOperationOrThrow({
      operation: { flatEntityToCreate: [flatTrigger] },
      caller,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    });

    return fromFlatTriggerToTriggerDto({ flatTrigger, ...maps });
  }

  async updateTrigger({
    input: { id, update },
    caller,
  }: {
    input: UpdateTriggerInput;
    caller: TriggerCaller;
  }): Promise<TriggerDTO> {
    const { flatTrigger, target, maps } = await this.findEditableTriggerOrThrow(
      { id, caller },
    );
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId: caller.workspaceId },
      );

    if (isDefined(update.settings) || isDefined(update.targetSettings)) {
      this.assertIsOwnedByWorkspaceOrThrow({
        applicationId: flatTrigger.applicationId,
        workspaceCustomApplicationId: workspaceCustomFlatApplication.id,
      });
    }

    const settings =
      isDefined(update.settings) && flatTrigger.type !== 'ONCE'
        ? computeTriggerSettingsOrThrow({
            type: flatTrigger.type,
            settings: update.settings,
            storedSettings: flatTrigger.settings,
            ...maps,
          })
        : undefined;
    const updatedFlatTrigger: FlatTrigger = {
      ...flatTrigger,
      isActive: update.isActive ?? flatTrigger.isActive,
      ...(isDefined(settings) && {
        settings,
        universalSettings: fromTriggerSettingsToUniversalTriggerSettings({
          settings,
          objectMetadataUniversalIdentifierById:
            maps.flatObjectMetadataMaps.universalIdentifierById,
          fieldMetadataUniversalIdentifierById:
            maps.flatFieldMetadataMaps.universalIdentifierById,
        }),
      }),
      ...(isDefined(update.targetSettings) && {
        targetSettings: this.computeTargetSettingsOrThrow({
          target,
          targetSettings: update.targetSettings,
        }),
      }),
      updatedAt: new Date().toISOString(),
    };

    await this.assertConnectedAccountIsUsableOrThrow({
      flatTrigger: updatedFlatTrigger,
      storedFlatTrigger: flatTrigger,
      caller,
    });
    await this.runTriggerOperationOrThrow({
      operation: { flatEntityToUpdate: [updatedFlatTrigger] },
      caller,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    });

    return fromFlatTriggerToTriggerDto({
      flatTrigger: updatedFlatTrigger,
      ...maps,
    });
  }

  async deleteTrigger({
    id,
    caller,
  }: {
    id: string;
    caller: TriggerCaller;
  }): Promise<TriggerDTO> {
    const { flatTrigger, maps } = await this.findEditableTriggerOrThrow({
      id,
      caller,
    });
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId: caller.workspaceId },
      );

    this.assertIsOwnedByWorkspaceOrThrow({
      applicationId: flatTrigger.applicationId,
      workspaceCustomApplicationId: workspaceCustomFlatApplication.id,
    });
    await this.runTriggerOperationOrThrow({
      operation: { flatEntityToDelete: [flatTrigger] },
      caller,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    });

    return fromFlatTriggerToTriggerDto({ flatTrigger, ...maps });
  }

  async findEditableTriggerOrThrow({
    id,
    caller,
  }: {
    id: string;
    caller: TriggerCaller;
  }): Promise<{
    flatTrigger: FlatTrigger;
    target: TriggerTarget;
    maps: Omit<
      Awaited<ReturnType<TriggerService['loadMaps']>>,
      'flatTriggerMaps'
    >;
  }> {
    const { flatTriggerMaps, ...maps } = await this.loadMaps(
      caller.workspaceId,
    );
    const flatTrigger = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: id,
      flatEntityMaps: flatTriggerMaps,
    });

    // The triggers of a conversation belong to one member and are managed from it
    if (!isDefined(flatTrigger) || isDefined(flatTrigger.inboxThreadId)) {
      throw new TriggerException({
        message: `Trigger ${id} not found`,
        code: TriggerExceptionCode.TRIGGER_NOT_FOUND,
      });
    }

    const target = getTriggerTargetOrThrow(flatTrigger);

    await this.triggerTargetAccessService.findAccessibleTargetOrThrow({
      target,
      operation: 'update',
      caller,
    });

    return { flatTrigger, target, maps };
  }

  private async loadMaps(workspaceId: string) {
    return this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatTriggerMaps',
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
    ]);
  }

  private computeTargetSettingsOrThrow({
    target,
    targetSettings,
  }: {
    target: TriggerTarget;
    targetSettings: Record<string, unknown> | undefined;
  }): TriggerTargetSettings {
    if (target.kind === 'agent') {
      return parseAgentTriggerTargetSettingsOrThrow(targetSettings);
    }

    return isDefined(targetSettings)
      ? throwInvalidTriggerInput(
          'Only a trigger that starts an agent takes target settings',
        )
      : null;
  }

  private assertIsOwnedByWorkspaceOrThrow({
    applicationId,
    workspaceCustomApplicationId,
  }: {
    applicationId: string;
    workspaceCustomApplicationId: string;
  }): void {
    if (applicationId !== workspaceCustomApplicationId) {
      throw new TriggerException({
        message:
          'An installed application ships this target: its triggers can only be paused or resumed here',
        code: TriggerExceptionCode.TRIGGER_TARGET_NOT_ALLOWED,
      });
    }
  }

  private async assertConnectedAccountIsUsableOrThrow({
    flatTrigger,
    storedFlatTrigger,
    caller,
  }: {
    flatTrigger: FlatTrigger;
    storedFlatTrigger?: FlatTrigger;
    caller: TriggerCaller;
  }): Promise<void> {
    if (!isFlatTriggerOfType(flatTrigger, 'APP_EVENT')) {
      return;
    }

    const { connectedAccountId, eventUniversalIdentifier } =
      flatTrigger.settings;

    if (
      !isDefined(connectedAccountId) ||
      (isDefined(storedFlatTrigger) &&
        isFlatTriggerOfType(storedFlatTrigger, 'APP_EVENT') &&
        storedFlatTrigger.settings.connectedAccountId === connectedAccountId &&
        storedFlatTrigger.settings.eventUniversalIdentifier ===
          eventUniversalIdentifier)
    ) {
      return;
    }

    const [connectedAccount, { flatEventMetadataMaps }] = await Promise.all([
      this.connectedAccountMetadataService.verifyUsableByCaller({
        id: connectedAccountId,
        workspaceId: caller.workspaceId,
        userWorkspaceId: isDefined(caller.authContext)
          ? getUserWorkspaceIdFromAuthContext(caller.authContext)
          : undefined,
      }),
      this.workspaceCacheService.getOrRecompute(caller.workspaceId, [
        'flatEventMetadataMaps',
      ]),
    ]);
    const flatEventMetadata =
      flatEventMetadataMaps.byUniversalIdentifier[eventUniversalIdentifier];

    if (
      isDefined(flatEventMetadata) &&
      connectedAccount.applicationId !== flatEventMetadata.applicationId
    ) {
      throwInvalidTriggerInput(
        'The connected account belongs to another application than the event',
      );
    }
  }

  private async runTriggerOperationOrThrow({
    operation,
    caller: { workspaceId, authContext },
    applicationUniversalIdentifier,
  }: {
    operation: Partial<FlatEntityToCreateDeleteUpdate<'trigger'>>;
    caller: TriggerCaller;
    applicationUniversalIdentifier: string;
  }): Promise<void> {
    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            trigger: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: [],
              ...operation,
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
        'Validation errors occurred while changing a trigger',
      );
    }
  }
}
