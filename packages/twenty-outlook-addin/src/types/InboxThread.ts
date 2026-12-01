export type InboxThread = {
  id: string;
  title: string | null;
  lastMessageText: string | null;
  lastActivityAt: string | null;
  isDirectMessage: boolean;
};
