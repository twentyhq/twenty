import { Command } from 'nest-commander';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { resolveLegacyWorkflowRunAs } from 'src/database/commands/upgrade-version-command/2-75/utils/resolve-legacy-workflow-run-as.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { findFlatRoleTargetFromForeignKey } from 'src/engine/metadata-modules/flat-role-target/utils/find-flat-role-target-from-foreign-key.util';
import { RoleTargetService } from 'src/engine/metadata-modules/role-target/services/role-target.service';
import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@RegisteredWorkspaceCommand('2.75.0', 1798029452920)
@Command({
  name: 'upgrade:2-75:backfill-workflow-run-as',
  description: 'Store who each existing workflow already runs as',
})
export class BackfillWorkflowRunAsCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationService: ApplicationService,
    private readonly roleTargetService: RoleTargetService,
    @InjectWorkspaceScopedRepository(WorkflowEntity)
    private readonly workflowRepository: WorkspaceScopedRepository<WorkflowEntity>,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const {
      flatWorkflowMaps,
      flatWorkspaceMemberMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatWorkflowMaps',
      'flatWorkspaceMemberMaps',
      'flatRoleMaps',
      'flatRoleTargetMaps',
    ]);

    const flatWorkflows = Object.values(flatWorkflowMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter((flatWorkflow) => !isDefined(flatWorkflow.runAs));

    if (!isNonEmptyArray(flatWorkflows)) {
      return;
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const resolvedWorkflows = flatWorkflows.map((flatWorkflow) => ({
      id: flatWorkflow.id,
      runAs: resolveLegacyWorkflowRunAs({
        flatWorkflow,
        workspaceCustomApplicationId: workspaceCustomFlatApplication.id,
        flatWorkspaceMemberMaps,
      }),
    }));

    const workflowIdsWithoutRole = resolvedWorkflows
      .filter(
        ({ id, runAs }) =>
          runAs.type === 'workflow' &&
          !isDefined(
            findFlatRoleTargetFromForeignKey({
              flatRoleTargetMaps,
              targetMetadataForeignKey: 'workflowId',
              targetId: id,
            }),
          ),
      )
      .map(({ id }) => id);

    const adminFlatRole = findFlatEntityByUniversalIdentifier({
      universalIdentifier: ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
      flatEntityMaps: flatRoleMaps,
    });

    if (isNonEmptyArray(workflowIdsWithoutRole) && !isDefined(adminFlatRole)) {
      this.logger.warn(
        `Workspace ${workspaceId}: no Admin role, ${workflowIdsWithoutRole.length} workflow(s) left without a role`,
      );
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: storing who ${resolvedWorkflows.length} workflow(s) run as, ${workflowIdsWithoutRole.length} with the Admin role`,
    );

    if (options.dryRun) {
      return;
    }

    if (isDefined(adminFlatRole)) {
      await this.roleTargetService.createMany({
        workspaceId,
        createRoleTargetInputs: workflowIdsWithoutRole.map((workflowId) => ({
          roleId: adminFlatRole.id,
          targetId: workflowId,
          targetMetadataForeignKey: 'workflowId',
        })),
      });
    }

    for (const { id, runAs } of resolvedWorkflows) {
      await this.workflowRepository.update(workspaceId, { id }, { runAs });
    }

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'flatWorkflowMaps',
    ]);
  }
}
