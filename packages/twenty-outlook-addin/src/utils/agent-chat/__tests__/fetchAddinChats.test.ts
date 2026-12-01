import { beforeEach, describe, expect, it, vi } from 'vitest';

import { rememberAddinChat } from '../addinChatStore';
import { fetchAddinChats } from '../fetchAddinChats';

const api = vi.hoisted(() => ({ queryChatThreads: vi.fn() }));

vi.mock('../../inbox/queryChatThreads', () => ({
  queryChatThreads: api.queryChatThreads,
}));
vi.mock('../../requireFreshSession', () => ({
  requireFreshSession: vi
    .fn()
    .mockResolvedValue({ issuer: 'https://acme.twenty.com' }),
}));

describe('fetchAddinChats', () => {
  beforeEach(() => {
    api.queryChatThreads.mockReset();
  });

  it('asks for nothing when the add-in has not started a chat', async () => {
    await expect(fetchAddinChats()).resolves.toEqual({
      threads: [],
      endCursor: null,
      hasNextPage: false,
    });
    expect(api.queryChatThreads).not.toHaveBeenCalled();
  });

  it("reads the add-in's chats and adds the email each one is about", async () => {
    rememberAddinChat({
      issuer: 'https://acme.twenty.com',
      chat: { threadId: 'thread-1', subject: 'Renewal' },
    });
    api.queryChatThreads.mockResolvedValue({
      threads: [
        {
          id: 'thread-1',
          title: 'Renewal summary',
          lastMessageText: null,
          lastActivityAt: null,
          isDirectMessage: false,
        },
      ],
      endCursor: null,
      hasNextPage: false,
    });

    const page = await fetchAddinChats();

    expect(page.threads[0].subject).toBe('Renewal');
    expect(api.queryChatThreads.mock.calls[0][0].getFilter('member-1')).toEqual(
      {
        id: { in: ['thread-1'] },
        workspaceMemberId: { eq: 'member-1' },
      },
    );
  });
});
