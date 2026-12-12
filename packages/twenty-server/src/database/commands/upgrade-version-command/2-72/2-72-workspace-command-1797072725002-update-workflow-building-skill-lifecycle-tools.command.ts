import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.72.0', 1797072725002)
@Command({
  name: 'upgrade:2-72:update-workflow-building-skill-lifecycle-tools',
  description:
    'Update the standard workflow-building skill to the merged workflow tools: save_workflow, get_workflow, update_workflow status, run_workflow and update_workflow_run',
})
export class UpdateWorkflowBuildingSkillLifecycleToolsCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['workflow-building'].universalIdentifier,
  ];
}
