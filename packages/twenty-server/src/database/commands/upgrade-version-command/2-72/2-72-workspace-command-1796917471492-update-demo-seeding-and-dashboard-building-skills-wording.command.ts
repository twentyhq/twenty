import { Command } from 'nest-commander';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { buildStandardSkillContentUpdates } from 'src/database/commands/upgrade-version-command/2-72/utils/build-standard-skill-content-updates.util';
import { computeStandardSkillContentByUniversalIdentifierOrThrow } from 'src/database/commands/upgrade-version-command/2-72/utils/compute-standard-skill-content-by-universal-identifier-or-throw.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const UPDATED_SKILL_UNIVERSAL_IDENTIFIERS = [
  STANDARD_SKILL['workspace-demo-seeding'].universalIdentifier,
  STANDARD_SKILL['dashboard-building'].universalIdentifier,
];

@RegisteredWorkspaceCommand('2.72.0', 1796917471492)
@Command({
  name: 'upgrade:2-72:update-demo-seeding-and-dashboard-building-skills-wording',
  description:
    'Update the standard workspace-demo-seeding and dashboard-building skills to state their view-field and chart grouping rules plainly',
})
export class UpdateDemoSeedingAndDashboardBuildingSkillsWordingCommand extends ProvisionedWorkspaceCommandRunner {
  private cachedStandardContentByUniversalIdentifier:
    | Record<string, string>
    | undefined;

  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const { flatSkillMaps } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['flatSkillMaps'],
    );

    const anyStandardSkill = UPDATED_SKILL_UNIVERSAL_IDENTIFIERS.map(
      (universalIdentifier) =>
        flatSkillMaps.byUniversalIdentifier[universalIdentifier],
    ).find(isDefined);

    if (!isDefined(anyStandardSkill)) {
      return;
    }

    const flatSkillsToUpdate = buildStandardSkillContentUpdates({
      existingFlatSkillMaps: flatSkillMaps,
      standardContentByUniversalIdentifier:
        this.getStandardContentByUniversalIdentifier(anyStandardSkill),
    });

    if (flatSkillsToUpdate.length === 0) {
      return;
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: updating ${flatSkillsToUpdate.map((flatSkill) => flatSkill.name).join(', ')}`,
    );

    if (options.dryRun) {
      return;
    }

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        {
          shouldDeferActions: false,
          workspaceId,
          isSystemBuild: true,
          applicationUniversalIdentifier:
            TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
          allFlatEntityOperationByMetadataName: {
            skill: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: flatSkillsToUpdate,
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        `Failed to update the workspace-demo-seeding and dashboard-building skills for workspace ${workspaceId}`,
      );
    }
  }

  private getStandardContentByUniversalIdentifier(
    existingSkill: Pick<FlatSkill, 'workspaceId' | 'applicationId'>,
  ): Record<string, string> {
    this.cachedStandardContentByUniversalIdentifier ??=
      computeStandardSkillContentByUniversalIdentifierOrThrow({
        universalIdentifiers: UPDATED_SKILL_UNIVERSAL_IDENTIFIERS,
        existingSkill,
      });

    return this.cachedStandardContentByUniversalIdentifier;
  }
}
