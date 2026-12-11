import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.72.0', 1797009682290)
@Command({
  name: 'upgrade:2-72:update-workflow-building-skill-tool-names',
  description:
    'Update the standard workflow-building skill to the renamed list_workflow_logic_functions and list_connected_accounts tools',
})
export class UpdateWorkflowBuildingSkillToolNamesCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['workflow-building'].universalIdentifier,
  ];
}
