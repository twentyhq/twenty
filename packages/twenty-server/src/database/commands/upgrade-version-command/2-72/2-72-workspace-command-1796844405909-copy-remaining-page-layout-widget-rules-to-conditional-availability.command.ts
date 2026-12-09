import { Command } from 'nest-commander';

import { CopyPageLayoutWidgetRulesToConditionalAvailabilityCommand } from 'src/database/commands/upgrade-version-command/2-63/2-63-workspace-command-1795522445881-copy-page-layout-widget-rules-to-conditional-availability.command';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';

// The API kept accepting rules as text only after the 2.63 copy ran
@RegisteredWorkspaceCommand('2.72.0', 1796844405909)
@Command({
  name: 'upgrade:2-72:copy-remaining-page-layout-widget-rules-to-conditional-availability',
  description:
    'Copy into a tree the visibility rule of page layout widgets still written only as text or json-logic',
})
export class CopyRemainingPageLayoutWidgetRulesToConditionalAvailabilityCommand extends CopyPageLayoutWidgetRulesToConditionalAvailabilityCommand {}
