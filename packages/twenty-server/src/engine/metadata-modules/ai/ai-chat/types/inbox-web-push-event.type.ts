export type InboxWebPushEvent =
  | {
      kind: 'MESSAGE';
      lastActivityAt: string;
    }
  | {
      kind: 'ASSIGNMENT';
      assigneeWorkspaceMemberId: string;
      assignerWorkspaceMemberId: string;
      assignedAt: string;
    };
