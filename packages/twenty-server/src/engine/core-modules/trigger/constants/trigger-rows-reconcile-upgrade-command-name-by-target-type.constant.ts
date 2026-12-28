import { RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-77/reconcile-logic-function-and-agent-triggers-upgrade-command-name.constant';
import { type TriggerTargetType } from 'src/engine/core-modules/trigger/types/trigger-target.type';

export const TRIGGER_ROWS_RECONCILE_UPGRADE_COMMAND_NAME_BY_TARGET_TYPE = {
  LOGIC_FUNCTION:
    RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME,
  AGENT: RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME,
} as const satisfies Partial<Record<TriggerTargetType, string>>;

export type TriggerRowsFencedTargetType =
  keyof typeof TRIGGER_ROWS_RECONCILE_UPGRADE_COMMAND_NAME_BY_TARGET_TYPE;

export const TRIGGER_ROWS_FENCED_TARGET_TYPES: TriggerRowsFencedTargetType[] = [
  'LOGIC_FUNCTION',
  'AGENT',
];
