import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.72.0', 1797072836813)
@Command({
  name: 'upgrade:2-72:update-view-building-skill-for-get-view-and-groups',
  description:
    'Update the view-building skill for get_view, filter groups, kanban groups and in-place view updates',
})
export class UpdateViewBuildingSkillForGetViewAndGroupsCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['view-building'].universalIdentifier,
  ];
}
