import { type InboxChannelThreadCursor } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-channel-thread-cursor.type';

export const encodeInboxChannelThreadCursor = (
  cursor: InboxChannelThreadCursor,
): string =>
  Buffer.from(
    JSON.stringify([cursor.lastActivityAt, cursor.id]),
    'utf8',
  ).toString('base64url');
