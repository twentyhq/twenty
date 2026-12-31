import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { msg } from '@lingui/core/macro';
import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type RunIdentityDescriptionDTO } from 'src/engine/core-modules/run-identity/dtos/run-identity-description.dto';
import { RunIdentityHolderService } from 'src/engine/core-modules/run-identity/services/run-identity-holder.service';
import { RunIdentityDescriptionService } from 'src/engine/core-modules/run-identity/services/run-identity-description.service';
import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { CoreWorkflowAccessService } from 'src/engine/core-modules/workflow/services/core-workflow-access.service';
import { type CoreWorkflowReadCaller } from 'src/engine/core-modules/workflow/types/core-workflow-read-caller.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import {
  WorkflowTriggerException,
  WorkflowTriggerExceptionCode,
} from 'src/modules/workflow/workflow-trigger/exceptions/workflow-trigger.exception';
import { type WorkflowRunWorkspaceEntity } from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';

@Injectable()
export class CoreWorkflowRunIdentityService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly coreWorkflowAccessService: CoreWorkflowAccessService,
    private readonly runIdentityDescriptionService: RunIdentityDescriptionService,
    private readonly runIdentityHolderService: RunIdentityHolderService,
  ) {}

  async findOneByCoreWorkflowId({
    workspaceId,
    coreWorkflowId,
  }: {
    workspaceId: string;
    coreWorkflowId: string;
  }): Promise<RunIdentityDescriptionDTO | null> {
    const workflow = await this.findWorkflow({ workspaceId, coreWorkflowId });

    return isDefined(workflow)
      ? this.describe({ workspaceId, workflow, identity: workflow.runAs })
      : null;
  }

  // Publishing decides what runs with that identity, so an editor must not borrow someone else's
  async findIdentityHeldByCallerOrThrow({
    workspaceId,
    coreWorkflowId,
  }: {
    workspaceId: string;
    coreWorkflowId: string;
  }): Promise<RunIdentity> {
    const workflow = await this.findWorkflow({ workspaceId, coreWorkflowId });
    const heldIdentity =
      await this.runIdentityHolderService.findIdentityHeldByCaller({
        workspaceId,
        identity: workflow?.runAs ?? null,
        authContext: getWorkspaceAuthContext(),
      });

    if (isDefined(heldIdentity)) {
      return heldIdentity;
    }

    const name = (
      await this.findOneByCoreWorkflowId({ workspaceId, coreWorkflowId })
    )?.name;

    if (!isDefined(name)) {
      throw new WorkflowTriggerException(
        'Nobody is set for this workflow to run as. A member can choose "Publish and run as me" in the app',
        WorkflowTriggerExceptionCode.RUN_IDENTITY_NOT_HELD,
        {
          userFriendlyMessage: msg`Nobody is set for this workflow to run as.`,
        },
      );
    }

    throw new WorkflowTriggerException(
      `This workflow runs as ${name}, so you cannot publish it. ${name} can publish it, or a member can choose "Publish and run as me" in the app`,
      WorkflowTriggerExceptionCode.RUN_IDENTITY_NOT_HELD,
      {
        userFriendlyMessage: msg`This workflow runs as ${name}. You can't publish as ${name}.`,
      },
    );
  }

  async findOneByWorkflowRunId({
    workspaceId,
    workflowRunId,
    ...caller
  }: CoreWorkflowReadCaller & {
    workspaceId: string;
    workflowRunId: string;
  }): Promise<RunIdentityDescriptionDTO | null> {
    const workflowRun =
      await this.workspaceOrmManager.executeInWorkspaceContext(() =>
        this.workspaceOrmManager
          .getRepository<WorkflowRunWorkspaceEntity>('workflowRun')
          .findOne({
            where: { id: workflowRunId },
            select: { id: true, coreWorkflowId: true, state: true },
          }),
      );

    if (!isDefined(workflowRun?.coreWorkflowId)) {
      return null;
    }

    const workflow = await this.findWorkflow({
      workspaceId,
      coreWorkflowId: workflowRun.coreWorkflowId,
    });

    const [visibleWorkflow] =
      await this.coreWorkflowAccessService.filterFlatWorkflowsVisibleToCaller({
        workspaceId,
        flatWorkflows: [workflow].filter(isDefined),
        ...caller,
      });

    return isDefined(visibleWorkflow)
      ? this.describe({
          workspaceId,
          workflow: visibleWorkflow,
          identity: workflowRun.state?.identity,
        })
      : null;
  }

  private async findWorkflow({
    workspaceId,
    coreWorkflowId,
  }: {
    workspaceId: string;
    coreWorkflowId: string;
  }): Promise<FlatWorkflow | undefined> {
    const { flatWorkflowMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkflowMaps',
      ]);

    return findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: coreWorkflowId,
      flatEntityMaps: flatWorkflowMaps,
    });
  }

  private async describe({
    workspaceId,
    workflow,
    identity,
  }: {
    workspaceId: string;
    workflow: Pick<FlatWorkflow, 'applicationId'>;
    identity: Pick<RunIdentity, 'authority'> | null | undefined;
  }): Promise<RunIdentityDescriptionDTO | null> {
    return isDefined(identity)
      ? this.runIdentityDescriptionService.describe({
          workspaceId,
          authority: identity.authority,
          applicationId: workflow.applicationId,
        })
      : null;
  }
}
