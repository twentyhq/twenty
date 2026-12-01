import { isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

import { ADDIN_CHATS_MAX_COUNT } from '../../constants/ADDIN_CHATS_MAX_COUNT';
import { ADDIN_CHATS_STORAGE_KEY } from '../../constants/ADDIN_CHATS_STORAGE_KEY';
import { type AddinChat } from '../../types/AddinChat';

const addinChatSchema = z.object({
  threadId: z.string().min(1),
  subject: z.string().nullable(),
});

type AddinChatsByIssuer = Record<string, AddinChat[]>;

// Entries are checked one by one, so a malformed one cannot erase the others
const readAddinChatsByIssuer = (): AddinChatsByIssuer => {
  let storedValue: unknown;

  try {
    storedValue = JSON.parse(
      localStorage.getItem(ADDIN_CHATS_STORAGE_KEY) ?? '{}',
    );
  } catch {
    return {};
  }

  if (!isPlainObject(storedValue)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(storedValue).map(([issuer, chats]) => [
      issuer,
      (Array.isArray(chats) ? chats : []).flatMap((chat: unknown) => {
        const parsedChat = addinChatSchema.safeParse(chat);

        return parsedChat.success ? [parsedChat.data] : [];
      }),
    ]),
  );
};

// Twenty does not record which app started a chat, so the add-in keeps the ones it started
export const readAddinChats = (issuer: string): AddinChat[] =>
  readAddinChatsByIssuer()[issuer] ?? [];

export const forgetAddinChats = (issuer: string) => {
  const { [issuer]: _forgottenChats, ...otherChats } = readAddinChatsByIssuer();

  localStorage.setItem(ADDIN_CHATS_STORAGE_KEY, JSON.stringify(otherChats));
};

export const rememberAddinChat = ({
  issuer,
  chat,
}: {
  issuer: string;
  chat: AddinChat;
}) => {
  const chatsByIssuer = readAddinChatsByIssuer();
  const otherChats = (chatsByIssuer[issuer] ?? []).filter(
    ({ threadId }) => threadId !== chat.threadId,
  );

  localStorage.setItem(
    ADDIN_CHATS_STORAGE_KEY,
    JSON.stringify({
      ...chatsByIssuer,
      [issuer]: [chat, ...otherChats].slice(0, ADDIN_CHATS_MAX_COUNT),
    }),
  );
};
