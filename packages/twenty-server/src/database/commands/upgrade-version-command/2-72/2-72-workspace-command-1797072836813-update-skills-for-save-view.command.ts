import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.72.0', 1797072836813)
@Command({
  name: 'upgrade:2-72:update-skills-for-save-view',
  description:
    'Update the skills that build views to get_view and save_view, which replace the view, view field, view filter and view sort tools',
})
export class UpdateSkillsForSaveViewCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['view-building'].universalIdentifier,
    STANDARD_SKILL['workspace-demo-seeding'].universalIdentifier,
    STANDARD_SKILL['dashboard-building'].universalIdentifier,
  ];
}
