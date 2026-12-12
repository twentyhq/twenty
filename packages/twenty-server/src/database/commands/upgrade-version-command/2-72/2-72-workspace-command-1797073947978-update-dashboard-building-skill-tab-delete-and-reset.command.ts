import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.72.0', 1797073947978)
@Command({
  name: 'upgrade:2-72:update-dashboard-building-skill-tab-delete-and-reset',
  description:
    'Update the dashboard-building skill for delete_page_layout_tab and reset_page_layout',
})
export class UpdateDashboardBuildingSkillTabDeleteAndResetCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['dashboard-building'].universalIdentifier,
  ];
}
