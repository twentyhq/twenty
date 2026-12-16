import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.73.0', 1797430604106)
@Command({
  name: 'upgrade:2-73:update-workflow-building-skill-use-defaults',
  description:
    'Update the standard workflow-building skill to build with defaults instead of asking: test record, related records, CODE steps, explicit bulk changes',
})
export class UpdateWorkflowBuildingSkillUseDefaultsCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['workflow-building'].universalIdentifier,
  ];
}
