import { isNonEmptyArray } from '@sniptt/guards';

import { type AddinChatThread } from '../../types/AddinChatThread';
import { type InboxThreadsPage } from '../../types/InboxThreadsPage';
import { queryChatThreads } from '../inbox/queryChatThreads';
import { requireFreshSession } from '../requireFreshSession';
import { readAddinChats } from './addinChatStore';

// The chats this add-in started in the workspace, newest activity first
export const fetchAddinChats = async ({
  after,
}: {
  after?: string | null;
} = {}): Promise<InboxThreadsPage<AddinChatThread>> => {
  const addinChats = readAddinChats((await requireFreshSession()).issuer);

  if (!isNonEmptyArray(addinChats)) {
    return { threads: [], endCursor: null, hasNextPage: false };
  }

  const subjectByThreadId = new Map(
    addinChats.map(({ threadId, subject }) => [threadId, subject]),
  );
  const page = await queryChatThreads({
    getFilter: (workspaceMemberId) => ({
      id: { in: [...subjectByThreadId.keys()] },
      workspaceMemberId: { eq: workspaceMemberId },
    }),
    after,
  });

  return {
    ...page,
    threads: page.threads.map((thread) => ({
      ...thread,
      subject: subjectByThreadId.get(thread.id) ?? null,
    })),
  };
};
