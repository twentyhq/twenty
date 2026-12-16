import { type InboxThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-access-args.type';

export type EndInboxThreadSnoozeJobData = InboxThreadAccessArgs & {
  snoozedUntil: string;
};
