import { Injectable } from '@nestjs/common';

import { ItemPermissionFlag } from 'twenty-shared/constants';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { buildPermissionFlagDeniedException } from 'src/engine/guards/utils/build-permission-flag-denied-exception.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import {
  TriggerException,
  TriggerExceptionCode,
} from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type TriggerCaller } from 'src/engine/metadata-modules/trigger/types/trigger-caller.type';
import { type TriggerTarget } from 'src/engine/metadata-modules/trigger/types/trigger-target.type';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { ItemAccessService } from 'src/engine/permissions/metadata-permissions/services/item-access.service';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';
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
    private readonly metadataVisibilityService: MetadataVisibilityService,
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
    if (target.kind === 'workflow' && operation === 'update') {
      throw new TriggerException({
        message:
          'The trigger of a workflow is part of its version: edit the workflow instead',
        code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      });
    }

    if (!(await this.hasTargetPermissionFlag({ target, operation, caller }))) {
      throw buildPermissionFlagDeniedException();
    }

    const accessibleTarget = await this.findReachableTarget({
      target,
      operation,
      caller,
    });

    if (!isDefined(accessibleTarget)) {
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
    return (await this.hasTargetPermissionFlag({
      target,
      operation: 'read',
      caller,
    }))
      ? this.findReachableTarget({ target, operation: 'read', caller })
      : undefined;
  }

  private async findReachableTarget({
    target,
    operation,
    caller,
  }: {
    target: TriggerTarget;
    operation: TriggerTargetOperation;
    caller: TriggerCaller;
  }): Promise<AccessibleTriggerTarget | undefined> {
    const visibleTarget = await this.findVisibleTarget({ target, caller });

    return isDefined(visibleTarget) &&
      (await this.applicationAccessService.isReachable({
        authContext: caller.authContext,
        callingApplication: caller.callingApplication,
        operation: operation === 'read' ? 'read' : 'manage',
        applicationId: visibleTarget.applicationId,
      }))
      ? visibleTarget
      : undefined;
  }

  private async findVisibleTarget({
    target,
    caller,
  }: {
    target: TriggerTarget;
    caller: TriggerCaller;
  }): Promise<AccessibleTriggerTarget | undefined> {
    switch (target.kind) {
      case 'logicFunction': {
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
        const [{ flatAgentMaps }, isVisibleToCaller] = await Promise.all([
          this.workspaceCacheService.getOrRecompute(caller.workspaceId, [
            'flatAgentMaps',
          ]),
          this.metadataVisibilityService.buildIsVisibleToCaller({
            workspaceId: caller.workspaceId,
            metadataName: 'agent',
            authContext: caller.authContext,
          }),
        ]);
        const flatAgent = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: target.id,
          flatEntityMaps: flatAgentMaps,
        });

        return isDefined(flatAgent) && isVisibleToCaller(flatAgent)
          ? { ...flatAgent, name: flatAgent.label }
          : undefined;
      }
      case 'workflow': {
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

  // What a workflow lets its caller read is decided per workflow
  private async hasTargetPermissionFlag({
    target,
    operation,
    caller,
  }: {
    target: TriggerTarget;
    operation: TriggerTargetOperation;
    caller: TriggerCaller;
  }): Promise<boolean> {
    return (
      target.kind === 'workflow' ||
      this.settingPermissionsService.hasPermissionFlag({
        authContext: caller.authContext,
        permissionFlag: PERMISSION_FLAG_BY_TARGET_KIND[target.kind][operation],
      })
    );
  }
}
