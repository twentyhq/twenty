import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.76.0', 1798289700000)
@Command({
  name: 'upgrade:2-76:update-roles-skill-to-save-role',
  description:
    'Update the standard roles skill to save_role, which replaces the tools that each changed one part of a role',
})
export class UpdateRolesSkillToSaveRoleCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL.roles.universalIdentifier,
  ];
}
