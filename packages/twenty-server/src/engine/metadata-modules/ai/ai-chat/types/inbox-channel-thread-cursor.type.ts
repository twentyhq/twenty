// A string, not a Date: keeps Postgres microseconds so pages never skip or repeat a chat
export type InboxChannelThreadCursor = {
  lastActivityAt: string | null;
  id: string;
};
