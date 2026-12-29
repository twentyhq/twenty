import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { msg } from '@lingui/core/macro';
import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type RunIdentityDescriptionDTO } from 'src/engine/core-modules/run-identity/dtos/run-identity-description.dto';
import { RunIdentityHolderService } from 'src/engine/core-modules/run-identity/services/run-identity-holder.service';
import { RunIdentityDescriptionService } from 'src/engine/core-modules/run-identity/services/run-identity-description.service';
import { type CoreWorkflowsByRunIdentityDTO } from 'src/engine/core-modules/workflow/dtos/core-workflows-by-run-identity.dto';
import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { WorkflowStatus } from 'src/engine/core-modules/workflow/enums/workflow-status.enum';
import { fromFlatWorkflowToCoreWorkflowDto } from 'src/engine/core-modules/workflow/utils/from-flat-workflow-to-core-workflow-dto.util';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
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
  async assertHeldByCallerOrThrow({
    workspaceId,
    coreWorkflowId,
  }: {
    workspaceId: string;
    coreWorkflowId: string;
  }): Promise<void> {
    const workflow = await this.findWorkflow({ workspaceId, coreWorkflowId });
    const isHeldByCaller = await this.runIdentityHolderService.isHeldByCaller({
      identity: workflow?.runAs ?? null,
      authContext: getWorkspaceAuthContext(),
    });

    if (isHeldByCaller) {
      return;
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

  async findManyRunningAsWorkspaceMember({
    workspaceMemberId,
    ...caller
  }: CoreWorkflowReadCaller & {
    workspaceId: string;
    workspaceMemberId: string;
  }): Promise<CoreWorkflowsByRunIdentityDTO> {
    const automaticWorkflows = await this.findAutomaticWorkflows(
      caller.workspaceId,
    );

    return this.toDtoVisibleToCaller({
      ...caller,
      workflows: automaticWorkflows.filter(
        ({ runAs }) =>
          runAs?.authority.type === 'workspaceMember' &&
          runAs.authority.workspaceMemberId === workspaceMemberId,
      ),
    });
  }

  async findManyWithoutAvailableIdentity(
    caller: CoreWorkflowReadCaller & { workspaceId: string },
  ): Promise<CoreWorkflowsByRunIdentityDTO> {
    const { workspaceId } = caller;
    const automaticWorkflows = await this.findAutomaticWorkflows(workspaceId);
    const identities = await Promise.all(
      automaticWorkflows.map((workflow) =>
        this.describe({ workspaceId, workflow, identity: workflow.runAs }),
      ),
    );

    return this.toDtoVisibleToCaller({
      ...caller,
      workflows: automaticWorkflows.filter(
        (_, index) => identities[index]?.isAvailable !== true,
      ),
    });
  }

  private async findAutomaticWorkflows(
    workspaceId: string,
  ): Promise<FlatWorkflow[]> {
    const { flatWorkflowMaps, coreWorkflowVersionsByCoreWorkflowId } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkflowMaps',
        'coreWorkflowVersionsByCoreWorkflowId',
      ]);

    return Object.values(flatWorkflowMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter(({ id }) =>
        coreWorkflowVersionsByCoreWorkflowId[
          id
        ]?.flatWorkflowVersionsInCreationOrder.some(
          ({ status, triggers }) =>
            status === WorkflowVersionStatus.ACTIVE &&
            isDefined(triggers?.[0]) &&
            triggers[0].type !== WorkflowTriggerType.MANUAL,
        ),
      );
  }

  private async toDtoVisibleToCaller({
    workspaceId,
    workflows,
    ...caller
  }: CoreWorkflowReadCaller & {
    workspaceId: string;
    workflows: FlatWorkflow[];
  }): Promise<CoreWorkflowsByRunIdentityDTO> {
    const visibleWorkflows =
      await this.coreWorkflowAccessService.filterFlatWorkflowsVisibleToCaller({
        workspaceId,
        flatWorkflows: workflows,
        ...caller,
      });
    const getCallerPermissions =
      await this.coreWorkflowAccessService.buildGetCallerPermissions({
        workspaceId,
      });

    return {
      workflows: visibleWorkflows.map((flatWorkflow) =>
        fromFlatWorkflowToCoreWorkflowDto({
          flatWorkflow,
          statuses: [WorkflowStatus.ACTIVE],
          callerPermissions: getCallerPermissions(flatWorkflow),
        }),
      ),
      hiddenCount: workflows.length - visibleWorkflows.length,
    };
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
