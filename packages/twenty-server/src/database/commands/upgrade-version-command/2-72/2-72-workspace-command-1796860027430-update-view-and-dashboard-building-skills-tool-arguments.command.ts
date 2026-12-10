import { Command } from 'nest-commander';

import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

@RegisteredWorkspaceCommand('2.72.0', 1796860027430)
@Command({
  name: 'upgrade:2-72:update-view-and-dashboard-building-skills-tool-arguments',
  description:
    'Update the standard view-building and dashboard-building skills to the renamed tool arguments',
})
export class UpdateViewAndDashboardBuildingSkillsToolArgumentsCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['view-building'].universalIdentifier,
    STANDARD_SKILL['dashboard-building'].universalIdentifier,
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
