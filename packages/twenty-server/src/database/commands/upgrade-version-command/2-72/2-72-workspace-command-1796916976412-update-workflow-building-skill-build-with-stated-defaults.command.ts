import { Command } from 'nest-commander';

import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@RegisteredWorkspaceCommand('2.72.0', 1796916976412)
@Command({
  name: 'upgrade:2-72:update-workflow-building-skill-build-with-stated-defaults',
  description:
    'Update the standard workflow-building skill so workflow builds proceed with stated defaults instead of asking',
})
export class UpdateWorkflowBuildingSkillBuildWithStatedDefaultsCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['workflow-building'].universalIdentifier,
  ];

  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    protected readonly workspaceCacheService: WorkspaceCacheService,
    protected readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {
    super(
      workspaceIteratorService,
      workspaceCacheService,
      workspaceMigrationValidateBuildAndRunService,
    );
  }
}
