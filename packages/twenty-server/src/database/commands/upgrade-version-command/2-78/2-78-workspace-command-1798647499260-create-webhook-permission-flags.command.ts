import { Command } from 'nest-commander';

import { BackfillStandardPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-53/2-53-workspace-command-1793198086907-backfill-standard-permission-flags.command';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';

@RegisteredWorkspaceCommand('2.78.0', 1798647499260)
@Command({
  name: 'upgrade:2-78:create-webhook-permission-flags',
  description:
    'Create the permission flags of single webhook actions, such as webhook.update, in existing workspaces',
})
export class CreateWebhookPermissionFlagsCommand extends BackfillStandardPermissionFlagsCommand {}
