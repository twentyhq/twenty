import { InjectDataSource } from '@nestjs/typeorm';

import { Command } from 'nest-commander';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { resolveLegacyWorkflowAuthority } from 'src/database/commands/upgrade-version-command/2-76/utils/resolve-legacy-workflow-authority.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { findFlatRoleTargetFromForeignKey } from 'src/engine/metadata-modules/flat-role-target/utils/find-flat-role-target-from-foreign-key.util';
import { RoleTargetService } from 'src/engine/metadata-modules/role-target/services/role-target.service';
import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@RegisteredWorkspaceCommand('2.76.0', 1798051963137)
@Command({
  name: 'upgrade:2-76:backfill-workflow-run-as',
  description: 'Store who each existing workflow already runs as',
})
export class BackfillWorkflowRunAsCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationService: ApplicationService,
    private readonly roleTargetService: RoleTargetService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
    dataSource,
  }: RunOnWorkspaceArgs): Promise<void> {
    const { flatWorkflowMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkflowMaps',
      ]);

    const flatWorkflows = Object.values(flatWorkflowMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter((flatWorkflow) => !isDefined(flatWorkflow.runAs));

    if (!isNonEmptyArray(flatWorkflows)) {
      return;
    }

    const { flatRoleMaps, flatRoleTargetMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRoleMaps',
        'flatRoleTargetMaps',
      ]);

    // A workspace without a schema has no members, and loading them would throw
    const flatWorkspaceMemberMaps = isDefined(dataSource)
      ? (
          await this.workspaceCacheService.getOrRecompute(workspaceId, [
            'flatWorkspaceMemberMaps',
          ])
        ).flatWorkspaceMemberMaps
      : { idByUserWorkspaceId: {} };

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const resolvedWorkflows = flatWorkflows.map((flatWorkflow) => ({
      id: flatWorkflow.id,
      authority: resolveLegacyWorkflowAuthority({
        flatWorkflow,
        workspaceCustomApplicationId: workspaceCustomFlatApplication.id,
        flatWorkspaceMemberMaps,
      }),
    }));

    const workflowIdsWithoutRole = resolvedWorkflows
      .filter(
        ({ id, authority }) =>
          authority.type === 'workflow' &&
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

    await this.dataSource.query(
      `UPDATE core."workflow" AS "workflow"
       SET "runAs" = resolved."runAs"::jsonb
       FROM unnest($2::uuid[], $3::text[]) AS resolved(id, "runAs")
       WHERE "workflow"."workspaceId" = $1
         AND "workflow".id = resolved.id
         AND "workflow"."runAs" IS NULL`,
      [
        workspaceId,
        resolvedWorkflows.map(({ id }) => id),
        resolvedWorkflows.map(({ authority }) =>
          JSON.stringify({ authority, limits: [] } satisfies RunIdentity),
        ),
      ],
    );

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'flatWorkflowMaps',
    ]);
  }
}
