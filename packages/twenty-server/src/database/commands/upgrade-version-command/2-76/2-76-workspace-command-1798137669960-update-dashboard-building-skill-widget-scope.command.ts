import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.76.0', 1798137669960)
@Command({
  name: 'upgrade:2-76:update-dashboard-building-skill-widget-scope',
  description:
    'Refresh the standard dashboard-building skill for widget changes and report delivery',
})
export class UpdateDashboardBuildingSkillWidgetScopeCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['dashboard-building'].universalIdentifier,
  ];
}
