import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';

// the member who wrote the message, or who answered the question, that wakes a paused run
export type AgentRunWaker =
  | { messageId: string }
  | {
      userWorkspaceId: string;
      applicationId: string | null;
      limits?: AccessLimit[];
    };
