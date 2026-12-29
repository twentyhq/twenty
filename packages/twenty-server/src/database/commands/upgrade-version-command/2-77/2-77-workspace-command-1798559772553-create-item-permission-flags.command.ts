import { Command } from 'nest-commander';

import { BackfillStandardPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-53/2-53-workspace-command-1793198086907-backfill-standard-permission-flags.command';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';

@RegisteredWorkspaceCommand('2.77.0', 1798559772553)
@Command({
  name: 'upgrade:2-77:create-item-permission-flags',
  description:
    'Create the permission flags of single actions, such as workflow.run, in existing workspaces',
})
export class CreateItemPermissionFlagsCommand extends BackfillStandardPermissionFlagsCommand {}
