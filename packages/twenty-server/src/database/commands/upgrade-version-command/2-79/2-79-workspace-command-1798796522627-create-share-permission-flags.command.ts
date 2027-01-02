import { Command } from 'nest-commander';

import { BackfillStandardPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-53/2-53-workspace-command-1793198086907-backfill-standard-permission-flags.command';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';

@RegisteredWorkspaceCommand('2.79.0', 1798796522627)
@Command({
  name: 'upgrade:2-79:create-share-permission-flags',
  description:
    'Create the permission flags for sharing workflows, agents, views and pages in existing workspaces',
})
export class CreateSharePermissionFlagsCommand extends BackfillStandardPermissionFlagsCommand {}
