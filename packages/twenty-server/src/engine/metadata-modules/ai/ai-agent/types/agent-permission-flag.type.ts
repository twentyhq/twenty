import { type ItemPermissionFlagType } from 'twenty-shared/application';

export type AgentPermissionFlag = Extract<
  ItemPermissionFlagType,
  `agent.${string}`
>;
