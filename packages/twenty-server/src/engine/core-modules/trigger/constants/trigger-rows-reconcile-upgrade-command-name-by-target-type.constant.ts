import { RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-77/reconcile-logic-function-and-agent-triggers-upgrade-command-name.constant';
import { RECONCILE_WORKFLOW_TRIGGERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-77/reconcile-workflow-triggers-upgrade-command-name.constant';
import { type LegacyTriggerTargetType } from 'src/engine/core-modules/trigger/types/legacy-trigger-target-type.type';

export const TRIGGER_ROWS_RECONCILE_UPGRADE_COMMAND_NAME_BY_TARGET_TYPE = {
  LOGIC_FUNCTION:
    RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME,
  AGENT: RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME,
  WORKFLOW: RECONCILE_WORKFLOW_TRIGGERS_UPGRADE_COMMAND_NAME,
} as const satisfies Record<LegacyTriggerTargetType, string>;
