import { ReconcileWorkflowTriggersSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-instance-command-slow-1798546411695-reconcile-workflow-triggers';
import { RECONCILE_WORKFLOW_TRIGGERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-77/reconcile-workflow-triggers-upgrade-command-name.constant';
import { getRegisteredInstanceCommandMetadata } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';

describe('RECONCILE_WORKFLOW_TRIGGERS_UPGRADE_COMMAND_NAME', () => {
  it('should be the name the reconcile command is recorded under', () => {
    const metadata = getRegisteredInstanceCommandMetadata(
      ReconcileWorkflowTriggersSlowInstanceCommand,
    );

    expect(
      `${metadata?.version}_${ReconcileWorkflowTriggersSlowInstanceCommand.name}_${metadata?.timestamp}`,
    ).toBe(RECONCILE_WORKFLOW_TRIGGERS_UPGRADE_COMMAND_NAME);
  });
});
