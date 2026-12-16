import { getMessengerChatCounterparts } from 'src/logic-functions/utils/get-messenger-chat-counterparts.util';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';

export const isMessengerGroupChat = (chat: UnipileChat): boolean =>
  chat.is_group || getMessengerChatCounterparts(chat).length > 1;
