import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.75.0', 1797874894948)
@Command({
  name: 'upgrade:2-75:update-data-manipulation-skill-import-directly',
  description:
    'Update the standard data-manipulation skill to import without a mapping confirmation and ask before updating existing records',
})
export class UpdateDataManipulationSkillImportDirectlyCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['data-manipulation'].universalIdentifier,
  ];
}
