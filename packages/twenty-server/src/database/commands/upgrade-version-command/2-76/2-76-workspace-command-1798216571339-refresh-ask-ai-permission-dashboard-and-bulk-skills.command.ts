import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.76.0', 1798216571339)
@Command({
  name: 'upgrade:2-76:refresh-ask-ai-permission-dashboard-and-bulk-skills',
  description:
    'Refresh the standard roles, dashboard building and data manipulation skills',
})
export class RefreshAskAiPermissionDashboardAndBulkSkillsCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL.roles.universalIdentifier,
    STANDARD_SKILL['dashboard-building'].universalIdentifier,
    STANDARD_SKILL['data-manipulation'].universalIdentifier,
  ];
}
