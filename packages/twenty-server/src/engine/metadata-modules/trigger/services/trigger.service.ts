import { Injectable } from '@nestjs/common';

import {
  type TriggerTargetSettings,
  type TriggerType,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v4, v7 } from 'uuid';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { buildPermissionFlagDeniedException } from 'src/engine/guards/utils/build-permission-flag-denied-exception.util';
import { EventTriggerAccessService } from 'src/engine/metadata-modules/event-metadata/services/event-trigger-access.service';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { resolveEffectiveAgent } from 'src/engine/metadata-modules/flat-agent/utils/resolve-effective-agent.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';
import { fromFlatTriggerToTriggerDto } from 'src/engine/metadata-modules/flat-trigger/utils/from-flat-trigger-to-trigger-dto.util';
import { fromTriggerSettingsToUniversalTriggerSettings } from 'src/engine/metadata-modules/flat-trigger/utils/from-trigger-settings-to-universal-trigger-settings.util';
import { type CreateTriggerInput } from 'src/engine/metadata-modules/trigger/dtos/create-trigger.input';
import { type TriggerDTO } from 'src/engine/metadata-modules/trigger/dtos/trigger.dto';
import { type UpdateTriggerInput } from 'src/engine/metadata-modules/trigger/dtos/update-trigger.input';
import { FollowableAppEventService } from 'src/engine/metadata-modules/trigger/services/followable-app-event.service';
import { TriggerTargetAccessService } from 'src/engine/metadata-modules/trigger/services/trigger-target-access.service';
import {
  TriggerException,
  TriggerExceptionCode,
} from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type FollowableAppEvent } from 'src/engine/metadata-modules/trigger/types/followable-app-event.type';
import { type TriggerCaller } from 'src/engine/metadata-modules/trigger/types/trigger-caller.type';
import { type TriggerTargetIds } from 'src/engine/metadata-modules/trigger/types/trigger-target-ids.type';
import { type TriggerTarget } from 'src/engine/metadata-modules/trigger/types/trigger-target.type';
import { assertRouteAuthenticationChangeAllowedOrThrow } from 'src/engine/metadata-modules/trigger/utils/assert-route-authentication-change-allowed-or-throw.util';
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
    private readonly eventTriggerAccessService: EventTriggerAccessService,
    private readonly followableAppEventService: FollowableAppEventService,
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

  async findReadableTriggersOfEvent({
    eventUniversalIdentifier,
    caller,
  }: {
    eventUniversalIdentifier: string;
    caller: TriggerCaller;
  }): Promise<TriggerDTO[]> {
    const [{ flatTriggerMaps, ...maps }, readableTargetIds] = await Promise.all(
      [
        this.loadMaps(caller.workspaceId),
        this.triggerTargetAccessService.findReadableTargetIds(caller),
      ],
    );

    return Object.values(flatTriggerMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter(
        (flatTrigger) =>
          isFlatTriggerOfType(flatTrigger, 'APP_EVENT') &&
          flatTrigger.settings.eventUniversalIdentifier ===
            eventUniversalIdentifier,
      )
      .filter(({ logicFunctionId, agentId, workflowId }) =>
        [logicFunctionId, agentId, workflowId].some(
          (targetId) => isDefined(targetId) && readableTargetIds.has(targetId),
        ),
      )
      .sort((first, second) => first.createdAt.localeCompare(second.createdAt))
      .map((flatTrigger) =>
        fromFlatTriggerToTriggerDto({ flatTrigger, ...maps }),
      );
  }

  async findTargetName({
    targetIds,
    workspaceId,
  }: {
    targetIds: TriggerTargetIds;
    workspaceId: string;
  }): Promise<string | null> {
    const { kind, id: flatEntityId } = getTriggerTargetOrThrow(targetIds);
    const { flatLogicFunctionMaps, flatAgentMaps, flatWorkflowMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatLogicFunctionMaps',
        'flatAgentMaps',
        'flatWorkflowMaps',
      ]);

    if (kind === 'agent') {
      const flatAgent = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId,
        flatEntityMaps: flatAgentMaps,
      });

      return isDefined(flatAgent)
        ? resolveEffectiveAgent(flatAgent).label
        : null;
    }

    const target =
      kind === 'workflow'
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId,
            flatEntityMaps: flatWorkflowMaps,
          })
        : findFlatEntityByIdInFlatEntityMaps({
            flatEntityId,
            flatEntityMaps: flatLogicFunctionMaps,
          });

    return target?.name ?? null;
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
      followableAppEvents: await this.findFollowableAppEvents({
        type: input.type,
        caller,
      }),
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

    if (
      update.isActive === true &&
      !flatTrigger.isActive &&
      isFlatTriggerOfType(flatTrigger, 'APP_EVENT') &&
      !(await this.eventTriggerAccessService.canListenToEvent({
        eventUniversalIdentifier: flatTrigger.settings.eventUniversalIdentifier,
        authContext: caller.authContext,
      }))
    ) {
      throw buildPermissionFlagDeniedException();
    }

    const settings =
      isDefined(update.settings) && flatTrigger.type !== 'ONCE'
        ? computeTriggerSettingsOrThrow({
            type: flatTrigger.type,
            settings: update.settings,
            storedSettings: flatTrigger.settings,
            followableAppEvents: await this.findFollowableAppEvents({
              type: flatTrigger.type,
              caller,
            }),
            ...maps,
          })
        : undefined;

    if (isDefined(settings)) {
      assertRouteAuthenticationChangeAllowedOrThrow({
        settings,
        storedSettings: flatTrigger.settings,
        caller,
      });
    }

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

  private async findFollowableAppEvents({
    type,
    caller,
  }: {
    type: TriggerType;
    caller: TriggerCaller;
  }): Promise<FollowableAppEvent[]> {
    return type === 'APP_EVENT'
      ? this.followableAppEventService.findFollowableAppEvents(caller)
      : [];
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
