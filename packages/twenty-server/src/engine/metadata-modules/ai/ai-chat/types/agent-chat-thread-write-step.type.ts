import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';

// Runs in a participant write's transaction, after the participant row is
// locked, in the order member activity takes the two locks
export type AgentChatThreadWriteStep = (context: {
  scope: WorkspaceTransactionScope;
  threadId: string;
}) => Promise<void>;
