import { Command } from 'nest-commander';

import { BackfillStandardPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-53/2-53-workspace-command-1793198086907-backfill-standard-permission-flags.command';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';

@RegisteredWorkspaceCommand('2.78.0', 1798720783851)
@Command({
  name: 'upgrade:2-78:create-page-layout-and-front-component-permission-flags',
  description:
    'Create the permission flags of single page, record layout, navigation and front component actions, such as page.update, in existing workspaces',
})
export class CreatePageLayoutAndFrontComponentPermissionFlagsCommand extends BackfillStandardPermissionFlagsCommand {}
