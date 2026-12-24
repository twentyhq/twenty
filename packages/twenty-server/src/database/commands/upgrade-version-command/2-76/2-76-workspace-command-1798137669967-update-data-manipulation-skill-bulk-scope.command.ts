import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.76.0', 1798137669967)
@Command({
  name: 'upgrade:2-76:update-data-manipulation-skill-bulk-scope',
  description:
    'Refresh the standard data-manipulation skill for previews and bulk updates',
})
export class UpdateDataManipulationSkillBulkScopeCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['data-manipulation'].universalIdentifier,
  ];
}
