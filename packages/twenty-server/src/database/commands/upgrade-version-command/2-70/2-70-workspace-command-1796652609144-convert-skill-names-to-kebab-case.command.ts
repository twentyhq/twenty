import { Inject } from '@nestjs/common';

import { Command } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { buildAvailableSkillName } from 'src/database/commands/upgrade-version-command/2-70/utils/build-available-skill-name.util';
import { isValidSkillName } from 'src/database/commands/upgrade-version-command/2-70/utils/is-valid-skill-name.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@RegisteredWorkspaceCommand('2.70.0', 1796652609144)
@Command({
  name: 'upgrade:2-70:convert-skill-names-to-kebab-case',
  description:
    'Rename workspace skills to lowercase hyphenated names so MCP clients accept them',
})
export class ConvertSkillNamesToKebabCaseCommand extends ProvisionedWorkspaceCommandRunner {
  @Inject(WorkspaceCacheService)
  private readonly workspaceCacheService: WorkspaceCacheService;

  @Inject(WorkspaceMigrationValidateBuildAndRunService)
  private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService;

  @Inject(ApplicationService)
  private readonly applicationService: ApplicationService;

  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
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

    const flatSkills = Object.values(flatSkillMaps.byUniversalIdentifier).filter(
      isDefined,
    );

    const flatSkillsWithInvalidName = flatSkills.filter(
      (flatSkill) => !isValidSkillName(flatSkill.name),
    );

    if (flatSkillsWithInvalidName.length === 0) {
      return;
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    // An installed application owns its skill names: its next sync would undo a rename
    const customFlatSkillsToRename = flatSkillsWithInvalidName.filter(
      (flatSkill) =>
        flatSkill.applicationId === workspaceCustomFlatApplication.id,
    );
    const applicationFlatSkillsToKeep = flatSkillsWithInvalidName.filter(
      (flatSkill) =>
        flatSkill.applicationId !== workspaceCustomFlatApplication.id,
    );

    if (applicationFlatSkillsToKeep.length > 0) {
      this.logger.warn(
        `Workspace ${workspaceId}: keeping ${applicationFlatSkillsToKeep.length} application skill name(s) the MCP Skills extension rejects: ${applicationFlatSkillsToKeep.map((flatSkill) => flatSkill.name).join(', ')}`,
      );
    }

    if (customFlatSkillsToRename.length === 0) {
      return;
    }

    const takenNames = new Set(flatSkills.map((flatSkill) => flatSkill.name));
    const now = new Date().toISOString();

    const flatSkillsToUpdate: FlatSkill[] = [];
    const renameDescriptions: string[] = [];

    for (const flatSkill of customFlatSkillsToRename) {
      const name = buildAvailableSkillName({
        name: flatSkill.name,
        label: flatSkill.label,
        takenNames,
      });

      takenNames.add(name);
      flatSkillsToUpdate.push({ ...flatSkill, name, updatedAt: now });
      renameDescriptions.push(`${flatSkill.name} -> ${name}`);
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: renaming skills ${renameDescriptions.join(', ')}`,
    );

    if (options.dryRun) {
      return;
    }

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          workspaceId,
          isSystemBuild: false,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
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
      throw new WorkspaceMigrationBuilderException(result);
    }
  }
}
