import { Command } from 'nest-commander';

import { BackfillStandardPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-53/2-53-workspace-command-1793198086907-backfill-standard-permission-flags.command';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';

@RegisteredWorkspaceCommand('2.78.0', 1798643301739)
@Command({
  name: 'upgrade:2-78:create-view-and-inbox-channel-permission-flags',
  description:
    'Create the view.read and inboxChannel.open permission flags in existing workspaces',
})
export class CreateViewAndInboxChannelPermissionFlagsCommand extends BackfillStandardPermissionFlagsCommand {}
