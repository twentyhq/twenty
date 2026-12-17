import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.72.0', 1797072571586)
@Command({
  name: 'upgrade:2-72:update-roles-skill-set-tool-names',
  description:
    'Update the standard roles skill to the renamed set_object_permissions, set_row_level_permission_rules and set_permission_flags tools',
})
export class UpdateRolesSkillSetToolNamesCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL.roles.universalIdentifier,
  ];
}
