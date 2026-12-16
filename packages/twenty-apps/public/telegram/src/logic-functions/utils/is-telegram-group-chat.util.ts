import { getTelegramChatCounterparts } from 'src/logic-functions/utils/get-telegram-chat-counterparts.util';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';

export const isTelegramGroupChat = (chat: UnipileChat): boolean =>
  chat.is_group || getTelegramChatCounterparts(chat).length > 1;
