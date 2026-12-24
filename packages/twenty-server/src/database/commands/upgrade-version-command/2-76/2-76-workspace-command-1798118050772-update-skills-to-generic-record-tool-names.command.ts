import { Command } from 'nest-commander';

import { StandardSkillContentUpdateCommandRunner } from 'src/database/commands/upgrade-version-command/2-72/utils/standard-skill-content-update.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

@RegisteredWorkspaceCommand('2.76.0', 1798118050772)
@Command({
  name: 'upgrade:2-76:update-skills-to-generic-record-tool-names',
  description:
    'Update the skills that name per-object record tools to the record tools taking objectName',
})
export class UpdateSkillsToGenericRecordToolNamesCommand extends StandardSkillContentUpdateCommandRunner {
  protected readonly updatedSkillUniversalIdentifiers = [
    STANDARD_SKILL['data-manipulation'].universalIdentifier,
    STANDARD_SKILL['workspace-demo-seeding'].universalIdentifier,
    STANDARD_SKILL['code-interpreter'].universalIdentifier,
    STANDARD_SKILL['deal-review'].universalIdentifier,
    STANDARD_SKILL['crm-hygiene'].universalIdentifier,
  ];
}
