import { describe, expect, it } from 'vitest';

import { ADDIN_CHATS_MAX_COUNT } from '../../../constants/ADDIN_CHATS_MAX_COUNT';
import { ADDIN_CHATS_STORAGE_KEY } from '../../../constants/ADDIN_CHATS_STORAGE_KEY';
import {
  forgetAddinChats,
  readAddinChats,
  rememberAddinChat,
} from '../addinChatStore';

const issuer = 'https://acme.twenty.com';

describe('addinChatStore', () => {
  it('keeps the newest chats first, per workspace, without duplicates', () => {
    rememberAddinChat({ issuer, chat: { threadId: 'a', subject: 'Renewal' } });
    rememberAddinChat({ issuer, chat: { threadId: 'b', subject: null } });
    rememberAddinChat({ issuer, chat: { threadId: 'a', subject: 'Renewal' } });
    rememberAddinChat({
      issuer: 'https://navy.twenty.com',
      chat: { threadId: 'c', subject: 'Other' },
    });

    expect(readAddinChats(issuer)).toEqual([
      { threadId: 'a', subject: 'Renewal' },
      { threadId: 'b', subject: null },
    ]);
  });

  it('caps the list and skips malformed entries', () => {
    localStorage.setItem(
      ADDIN_CHATS_STORAGE_KEY,
      JSON.stringify({
        [issuer]: [{ threadId: 42 }, { threadId: 'ok', subject: null }],
      }),
    );

    expect(readAddinChats(issuer)).toEqual([{ threadId: 'ok', subject: null }]);

    for (let index = 0; index < ADDIN_CHATS_MAX_COUNT + 5; index += 1) {
      rememberAddinChat({
        issuer,
        chat: { threadId: `thread-${index}`, subject: null },
      });
    }

    expect(readAddinChats(issuer)).toHaveLength(ADDIN_CHATS_MAX_COUNT);
    expect(readAddinChats(issuer)[0]).toEqual({
      threadId: `thread-${ADDIN_CHATS_MAX_COUNT + 4}`,
      subject: null,
    });
  });

  it('forgets a workspace on sign-out and keeps the others', () => {
    rememberAddinChat({ issuer, chat: { threadId: 'a', subject: 'Renewal' } });
    rememberAddinChat({
      issuer: 'https://navy.twenty.com',
      chat: { threadId: 'c', subject: null },
    });

    forgetAddinChats(issuer);

    expect(readAddinChats(issuer)).toEqual([]);
    expect(readAddinChats('https://navy.twenty.com')).toHaveLength(1);
  });
});
