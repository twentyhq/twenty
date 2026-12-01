import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fieldMetadata } from '../../../testing/objectMetadataFixtures';
import { type ObjectMetadata } from '../../../types/ObjectMetadata';
import { fetchInboxThreads } from '../fetchInboxThreads';

const api = vi.hoisted(() => ({
  fetchObjectMetadata: vi.fn(),
  fetchCurrentWorkspaceMemberId: vi.fn(),
  requestGraphql: vi.fn(),
}));

vi.mock('../../metadata/fetchObjectMetadata', () => ({
  fetchObjectMetadata: api.fetchObjectMetadata,
}));
vi.mock('../fetchCurrentWorkspaceMemberId', () => ({
  fetchCurrentWorkspaceMemberId: api.fetchCurrentWorkspaceMemberId,
}));
vi.mock('../../requestGraphql', () => ({
  requestGraphql: api.requestGraphql,
}));
vi.mock('../../requireFreshSession', () => ({
  requireFreshSession: vi.fn().mockResolvedValue({}),
}));

const threadMetadata = (nameSingular: string): ObjectMetadata => ({
  nameSingular,
  namePlural: `${nameSingular}s`,
  labelSingular: 'Thread',
  icon: null,
  isSystem: true,
  labelIdentifierFieldMetadataId: null,
  fieldsList: [fieldMetadata({ name: 'title' })],
});

describe('fetchInboxThreads', () => {
  beforeEach(() => {
    api.requestGraphql.mockReset();
    api.fetchCurrentWorkspaceMemberId.mockResolvedValue('member-1');
  });

  it('reads the threads assigned to the person, newest first', async () => {
    api.fetchObjectMetadata.mockResolvedValue([threadMetadata('inboxThread')]);
    api.requestGraphql.mockResolvedValue({
      inboxThreads: {
        pageInfo: { hasNextPage: true, endCursor: 'cursor-2' },
        edges: [
          {
            node: {
              id: 'thread-1',
              title: 'Follow up with Acme',
              conversationType: 'STANDARD',
              lastActivityAt: '2026-12-01T09:00:00.000Z',
              lastMessageText: 'Done.',
            },
          },
          {
            node: {
              id: 'thread-2',
              title: null,
              conversationType: 'DIRECT_MESSAGE',
              lastActivityAt: null,
              lastMessageText: '',
            },
          },
        ],
      },
    });

    const page = await fetchInboxThreads({ filter: 'assigned' });

    expect(page.threads).toEqual([
      {
        id: 'thread-1',
        title: 'Follow up with Acme',
        lastActivityAt: '2026-12-01T09:00:00.000Z',
        lastMessageText: 'Done.',
        isDirectMessage: false,
      },
      {
        id: 'thread-2',
        title: null,
        lastActivityAt: null,
        lastMessageText: null,
        isDirectMessage: true,
      },
    ]);
    expect(page).toMatchObject({ endCursor: 'cursor-2', hasNextPage: true });

    const [{ query, variables }] = api.requestGraphql.mock.calls[0];

    expect(query).toContain('$filter: InboxThreadFilterInput');
    expect(query).toContain('inboxThreads(');
    expect(variables.filter.and).toContainEqual(
      expect.objectContaining({ assigneeId: { eq: 'member-1' } }),
    );
    expect(variables.orderBy).toEqual([{ lastActivityAt: 'DescNullsLast' }]);
  });

  it('falls back to the legacy thread object name', async () => {
    api.fetchObjectMetadata.mockResolvedValue([
      threadMetadata('agentChatThread'),
    ]);
    api.requestGraphql.mockResolvedValue({ agentChatThreads: { edges: [] } });

    await expect(
      fetchInboxThreads({ filter: 'active', after: 'cursor-1' }),
    ).resolves.toEqual({ threads: [], endCursor: null, hasNextPage: false });
    expect(api.requestGraphql.mock.calls[0][0].variables.after).toBe(
      'cursor-1',
    );
    expect(api.requestGraphql.mock.calls[0][0].query).toContain(
      'agentChatThreads(',
    );
  });

  it('says when the workspace has no inbox', async () => {
    api.fetchObjectMetadata.mockResolvedValue([]);

    await expect(fetchInboxThreads({ filter: 'active' })).rejects.toThrow(
      'Conversations are not available in this workspace.',
    );
  });
});
