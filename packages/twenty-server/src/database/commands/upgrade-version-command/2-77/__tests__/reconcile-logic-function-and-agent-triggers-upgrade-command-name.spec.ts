import { ReconcileLogicFunctionAndAgentTriggersSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-instance-command-slow-1798388197578-reconcile-logic-function-and-agent-triggers';
import { RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-77/reconcile-logic-function-and-agent-triggers-upgrade-command-name.constant';
import { getRegisteredInstanceCommandMetadata } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';

describe('RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME', () => {
  it('should be the name the reconcile command is recorded under', () => {
    const metadata = getRegisteredInstanceCommandMetadata(
      ReconcileLogicFunctionAndAgentTriggersSlowInstanceCommand,
    );

    expect(
      `${metadata?.version}_${ReconcileLogicFunctionAndAgentTriggersSlowInstanceCommand.name}_${metadata?.timestamp}`,
    ).toBe(RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME);
  });
});
