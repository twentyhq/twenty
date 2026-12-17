import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.72.0', 1797030140157)
@Command({
  name: 'upgrade:2-72:update-skills-to-view-tool-names',
  description:
    'Update the standard skills that name view field, filter and sort tools to their create_view_fields, create_view_filters, ... names',
})
export class UpdateSkillsToViewToolNamesCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['dashboard-building'].universalIdentifier,
    STANDARD_SKILL['view-building'].universalIdentifier,
    STANDARD_SKILL['workspace-demo-seeding'].universalIdentifier,
  ];
}
