// Parent-first order is also the durable migration cursor order. Append only.
export const AGENT_HISTORY_OBJECT_NAMES = [
  'inboxThread',
  'agentTurn',
  'inboxMessage',
  'inboxMessagePart',
] as const;
