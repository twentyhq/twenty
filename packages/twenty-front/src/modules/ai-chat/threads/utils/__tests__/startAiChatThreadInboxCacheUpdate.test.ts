import { InMemoryCache } from '@apollo/client';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { startAiChatThreadInboxCacheUpdate } from '@/ai-chat/threads/utils/startAiChatThreadInboxCacheUpdate';

const INITIAL_TIME = '2026-10-01T10:00:00.000Z';
const ACTION_TIME = '2026-10-01T10:01:00.000Z';
const SERVER_TIME = '2026-10-01T10:02:00.000Z';

describe('startAiChatThreadInboxCacheUpdate', () => {
  it('commits only participants returned by the server and restores the others', () => {
    const participant = {
      __typename: 'InboxThreadParticipant',
      archivedAt: null,
      updatedAt: INITIAL_TIME,
    };
    const cache = new InMemoryCache().restore({
      'InboxThreadParticipant:first': { ...participant, id: 'first' },
      'InboxThreadParticipant:second': { ...participant, id: 'second' },
    });
    const update = startAiChatThreadInboxCacheUpdate({
      objectMetadataItems: [],
      cache,
      objectNameSingular: StandardObjectNameSingular.InboxThreadParticipant,
      updates: ['first', 'second'].map((id) => ({
        id,
        archivedAt: ACTION_TIME,
      })),
    });

    expect(cache.extract(true)).toMatchObject({
      'InboxThreadParticipant:first': { archivedAt: ACTION_TIME },
      'InboxThreadParticipant:second': { archivedAt: ACTION_TIME },
    });

    update.commit([
      {
        __typename: 'AgentChatThreadParticipant',
        id: 'first',
        updatedAt: SERVER_TIME,
        archivedAt: SERVER_TIME,
      },
    ]);

    expect(cache.extract(true)).toMatchObject({
      'InboxThreadParticipant:first': {
        __typename: 'InboxThreadParticipant',
        archivedAt: SERVER_TIME,
      },
      'InboxThreadParticipant:second': { archivedAt: null },
    });
  });

  it.each(['commit', 'rollback'] as const)(
    'keeps a newer channel update on %s',
    (resolution) => {
      const cache = new InMemoryCache().restore({
        'InboxThread:first': {
          id: 'first',
          __typename: 'InboxThread',
          updatedAt: INITIAL_TIME,
          channelArchivedAt: null,
        },
      });
      const update = startAiChatThreadInboxCacheUpdate({
        objectMetadataItems: [],
        cache,
        objectNameSingular: StandardObjectNameSingular.InboxThread,
        updates: [{ id: 'first', channelArchivedAt: ACTION_TIME }],
      });

      cache.modify({
        id: 'InboxThread:first',
        fields: {
          updatedAt: () => SERVER_TIME,
          channelArchivedAt: () => SERVER_TIME,
        },
      });

      update[resolution]();

      expect(cache.extract(true)['InboxThread:first']).toMatchObject({
        channelArchivedAt: SERVER_TIME,
      });
    },
  );
});
