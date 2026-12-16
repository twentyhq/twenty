import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.73.0', 1797434353885)
@Command({
  name: 'upgrade:2-73:update-dashboard-building-skill-widget-data-and-tabs',
  description:
    'Update the dashboard-building skill for list_page_layouts, get_page_layout, get_widget_data, multi-tab create_complete_dashboard and relation group-by labels',
})
export class UpdateDashboardBuildingSkillWidgetDataAndTabsCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['dashboard-building'].universalIdentifier,
  ];
}
