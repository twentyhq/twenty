import { type UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';

export type AgentRunUsageOperationType =
  | UsageOperationType.AI_CHAT_TOKEN
  | UsageOperationType.AI_WORKFLOW_TOKEN;
