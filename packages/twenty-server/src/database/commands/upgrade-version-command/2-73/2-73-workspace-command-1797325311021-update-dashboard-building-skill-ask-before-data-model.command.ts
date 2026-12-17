import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.73.0', 1797325311021)
@Command({
  name: 'upgrade:2-73:update-dashboard-building-skill-ask-before-data-model',
  description:
    'Update the standard dashboard-building skill to ask before creating a field or select option',
})
export class UpdateDashboardBuildingSkillAskBeforeDataModelCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['dashboard-building'].universalIdentifier,
  ];
}
