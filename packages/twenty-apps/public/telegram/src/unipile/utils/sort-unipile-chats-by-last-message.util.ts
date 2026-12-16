import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { parseUnipileTimestamp } from 'src/unipile/utils/parse-unipile-timestamp.util';

export const sortUnipileChatsByLastMessage = (
  chats: UnipileChat[],
): UnipileChat[] =>
  [...chats].sort(
    (chat, otherChat) =>
      (parseUnipileTimestamp(otherChat.last_message_timestamp) ?? 0) -
      (parseUnipileTimestamp(chat.last_message_timestamp) ?? 0),
  );
