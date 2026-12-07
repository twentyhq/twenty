export type AgentChatWebPushEvent =
  | {
      kind: 'MESSAGE';
      lastActivityAt: string;
      questionMessageId: string | null;
    }
  | {
      kind: 'ASSIGNMENT';
      assigneeWorkspaceMemberId: string;
      assignerWorkspaceMemberId: string;
      assignedAt: string;
    };
