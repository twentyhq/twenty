import { type InboxThread } from './InboxThread';

export type AddinChatThread = InboxThread & {
  subject: string | null;
};
