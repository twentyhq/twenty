import { getInstagramChatCounterparts } from 'src/logic-functions/utils/get-instagram-chat-counterparts.util';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';

export const isInstagramGroupChat = (chat: UnipileChat): boolean =>
  chat.is_group || getInstagramChatCounterparts(chat).length > 1;
