import { Injectable } from '@nestjs/common';

import { ItemPermissionFlag } from 'twenty-shared/constants';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { buildPermissionFlagDeniedException } from 'src/engine/guards/utils/build-permission-flag-denied-exception.util';
import { AgentAccessService } from 'src/engine/metadata-modules/ai/ai-agent/services/agent-access.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import {
  TriggerException,
  TriggerExceptionCode,
} from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type TriggerCaller } from 'src/engine/metadata-modules/trigger/types/trigger-caller.type';
import { type TriggerTarget } from 'src/engine/metadata-modules/trigger/types/trigger-target.type';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { ItemAccessService } from 'src/engine/permissions/metadata-permissions/services/item-access.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type TriggerTargetOperation = 'read' | 'update';

type AccessibleTriggerTarget = {
  id: string;
  universalIdentifier: string;
  applicationId: string;
  name: string | null;
};

const PERMISSION_FLAG_BY_TARGET_KIND = {
  logicFunction: {
    read: ItemPermissionFlag.LOGIC_FUNCTION_READ,
    update: ItemPermissionFlag.LOGIC_FUNCTION_UPDATE,
  },
  agent: {
    read: ItemPermissionFlag.AGENT_READ,
    update: ItemPermissionFlag.AGENT_UPDATE,
  },
} as const;

// A trigger has no permission of its own: whoever may read or change its target may do so to its triggers
@Injectable()
export class TriggerTargetAccessService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly agentAccessService: AgentAccessService,
    private readonly itemAccessService: ItemAccessService,
    private readonly applicationAccessService: ApplicationAccessService,
  ) {}

  async findAccessibleTargetOrThrow({
    target,
    operation,
    caller,
  }: {
    target: TriggerTarget;
    operation: TriggerTargetOperation;
    caller: TriggerCaller;
  }): Promise<AccessibleTriggerTarget> {
    const accessibleTarget = await this.findPermittedTargetOrThrow({
      target,
      operation,
      caller,
    });

    if (
      !isDefined(accessibleTarget) ||
      !(await this.applicationAccessService.isReachable({
        authContext: caller.authContext,
        callingApplication: caller.callingApplication,
        operation: operation === 'read' ? 'read' : 'manage',
        applicationId: accessibleTarget.applicationId,
      }))
    ) {
      throw new TriggerException({
        message: 'Trigger target not found',
        code: TriggerExceptionCode.TRIGGER_TARGET_NOT_FOUND,
      });
    }

    return accessibleTarget;
  }

  async findReadableTarget({
    target,
    caller,
  }: {
    target: TriggerTarget;
    caller: TriggerCaller;
  }): Promise<AccessibleTriggerTarget | undefined> {
    try {
      return await this.findAccessibleTargetOrThrow({
        target,
        operation: 'read',
        caller,
      });
    } catch (error) {
      if (
        (error instanceof PermissionsException &&
          error.code === PermissionsExceptionCode.PERMISSION_DENIED) ||
        (error instanceof TriggerException &&
          error.code === TriggerExceptionCode.TRIGGER_TARGET_NOT_FOUND)
      ) {
        return undefined;
      }

      throw error;
    }
  }

  private async findPermittedTargetOrThrow({
    target,
    operation,
    caller,
  }: {
    target: TriggerTarget;
    operation: TriggerTargetOperation;
    caller: TriggerCaller;
  }): Promise<AccessibleTriggerTarget | undefined> {
    switch (target.kind) {
      case 'logicFunction': {
        await this.assertHasPermissionFlagOrThrow({
          caller,
          permissionFlag:
            PERMISSION_FLAG_BY_TARGET_KIND.logicFunction[operation],
        });

        const { flatLogicFunctionMaps } =
          await this.workspaceCacheService.getOrRecompute(caller.workspaceId, [
            'flatLogicFunctionMaps',
          ]);

        return findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: target.id,
          flatEntityMaps: flatLogicFunctionMaps,
        });
      }
      case 'agent': {
        const flatAgent = await this.agentAccessService.findPermittedAgent({
          agentId: target.id,
          workspaceId: caller.workspaceId,
          permissionFlag: PERMISSION_FLAG_BY_TARGET_KIND.agent[operation],
          authContext: caller.authContext,
        });

        return isDefined(flatAgent)
          ? { ...flatAgent, name: flatAgent.label }
          : undefined;
      }
      case 'workflow': {
        if (operation === 'update') {
          throw new TriggerException({
            message:
              'The trigger of a workflow is part of its version: edit the workflow instead',
            code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
          });
        }

        const [{ flatWorkflowMaps }, isReadableByCaller] = await Promise.all([
          this.workspaceCacheService.getOrRecompute(caller.workspaceId, [
            'flatWorkflowMaps',
          ]),
          this.itemAccessService.buildIsPermittedToCaller({
            workspaceId: caller.workspaceId,
            metadataName: 'workflow',
            permissionFlag: ItemPermissionFlag.WORKFLOW_READ,
            authContext: caller.authContext,
          }),
        ]);
        const flatWorkflow = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: target.id,
          flatEntityMaps: flatWorkflowMaps,
        });

        return isDefined(flatWorkflow) && isReadableByCaller(flatWorkflow)
          ? flatWorkflow
          : undefined;
      }
      default:
        return assertUnreachable(target);
    }
  }

  private async assertHasPermissionFlagOrThrow({
    caller,
    permissionFlag,
  }: {
    caller: TriggerCaller;
    permissionFlag: (typeof PERMISSION_FLAG_BY_TARGET_KIND)['logicFunction'][TriggerTargetOperation];
  }): Promise<void> {
    if (
      !(await this.settingPermissionsService.hasPermissionFlag({
        authContext: caller.authContext,
        permissionFlag,
      }))
    ) {
      throw buildPermissionFlagDeniedException();
    }
  }
}
