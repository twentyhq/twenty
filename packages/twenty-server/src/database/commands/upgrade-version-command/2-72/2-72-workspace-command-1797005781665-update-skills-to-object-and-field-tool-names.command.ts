import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.72.0', 1797005781665)
@Command({
  name: 'upgrade:2-72:update-skills-to-object-and-field-tool-names',
  description:
    'Update the standard skills that name object and field tools to their list_objects, create_fields, ... names',
})
export class UpdateSkillsToObjectAndFieldToolNamesCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['dashboard-building'].universalIdentifier,
    STANDARD_SKILL['metadata-building'].universalIdentifier,
    STANDARD_SKILL.roles.universalIdentifier,
    STANDARD_SKILL['view-building'].universalIdentifier,
    STANDARD_SKILL['workspace-demo-seeding'].universalIdentifier,
  ];
}
