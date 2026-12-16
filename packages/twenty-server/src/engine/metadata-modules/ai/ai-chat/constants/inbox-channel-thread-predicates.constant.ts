import { InboxChannelThreadStatus } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-thread-status.enum';

// Over alias "thread"; must match the client's inbox status logic
const isActiveAfter = (column: string) =>
  `COALESCE(thread."lastActivityAt" > ${column}, false)`;

const IS_OPEN = `(thread."channelArchivedAt" IS NULL OR ${isActiveAfter('thread."channelArchivedAt"')})`;

export const INBOX_CHANNEL_THREAD_PREDICATES = {
  STATUS: {
    [InboxChannelThreadStatus.OPEN]: IS_OPEN,
    [InboxChannelThreadStatus.SNOOZED]: `(thread."channelArchivedAt" IS NOT NULL AND thread."channelSnoozedUntil" IS NOT NULL AND NOT ${isActiveAfter('thread."channelArchivedAt"')})`,
    [InboxChannelThreadStatus.DONE]: `(thread."channelArchivedAt" IS NOT NULL AND thread."channelSnoozedUntil" IS NULL AND NOT ${isActiveAfter('thread."channelArchivedAt"')})`,
  } satisfies Record<InboxChannelThreadStatus, string>,
} as const;
