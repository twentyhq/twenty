import { isDefined } from 'twenty-sdk/utils';
import { describe, expect, it, vi } from 'vitest';

import { findTeamsMemberConversationReference } from 'src/features/chat/logic-functions/data/find-teams-member-conversation-reference';

const WORKSPACE_MEMBER_ID = 'workspace-member-1';
const SERVICE_URL = 'https://smba.trafficmanager.net/amer/';
const CONVERSATION_ID = 'a:personal-conversation';

const buildClient = ({
  linkedTeamsUserAadObjectIds,
  requestNode,
}: {
  linkedTeamsUserAadObjectIds: (string | null)[];
  requestNode?: {
    teamsServiceUrl: string | null;
    teamsConversationId: string | null;
  };
}) => ({
  query: vi
    .fn()
    .mockResolvedValueOnce({
      teamsUserLinks: {
        edges: linkedTeamsUserAadObjectIds.map((teamsUserAadObjectId) => ({
          node: { teamsUserAadObjectId },
        })),
      },
    })
    .mockResolvedValueOnce({
      teamsAssistantRequests: {
        edges: isDefined(requestNode) ? [{ node: requestNode }] : [],
      },
    }),
});

describe('findTeamsMemberConversationReference', () => {
  it('should return the latest personal chat of the Teams accounts currently linked to the member', async () => {
    const client = buildClient({
      linkedTeamsUserAadObjectIds: ['aad-1', null, 'aad-2'],
      requestNode: {
        teamsServiceUrl: SERVICE_URL,
        teamsConversationId: CONVERSATION_ID,
      },
    });

    await expect(
      findTeamsMemberConversationReference({
        client,
        workspaceMemberId: WORKSPACE_MEMBER_ID,
      }),
    ).resolves.toEqual({
      serviceUrl: SERVICE_URL,
      conversationId: CONVERSATION_ID,
    });
    expect(client.query).toHaveBeenNthCalledWith(1, {
      teamsUserLinks: expect.objectContaining({
        __args: {
          filter: { workspaceMemberId: { eq: WORKSPACE_MEMBER_ID } },
        },
      }),
    });
    expect(client.query).toHaveBeenNthCalledWith(2, {
      teamsAssistantRequests: expect.objectContaining({
        __args: {
          filter: {
            teamsUserAadObjectId: { in: ['aad-1', 'aad-2'] },
            teamsConversationType: { eq: 'personal' },
          },
          orderBy: [{ createdAt: 'DescNullsLast' }],
          first: 1,
        },
      }),
    });
  });

  it('should not look for a chat when the member has no linked Teams account', async () => {
    const client = buildClient({ linkedTeamsUserAadObjectIds: [] });

    await expect(
      findTeamsMemberConversationReference({
        client,
        workspaceMemberId: WORKSPACE_MEMBER_ID,
      }),
    ).resolves.toBeUndefined();
    expect(client.query).toHaveBeenCalledTimes(1);
  });

  it('should return nothing when no linked account has a personal chat with the bot', async () => {
    const client = buildClient({ linkedTeamsUserAadObjectIds: ['aad-1'] });

    await expect(
      findTeamsMemberConversationReference({
        client,
        workspaceMemberId: WORKSPACE_MEMBER_ID,
      }),
    ).resolves.toBeUndefined();
  });

  it.each([
    [
      'service URL',
      { teamsServiceUrl: null, teamsConversationId: CONVERSATION_ID },
    ],
    [
      'conversation ID',
      { teamsServiceUrl: SERVICE_URL, teamsConversationId: '' },
    ],
  ])(
    'should return nothing when the latest chat has no %s',
    async (_, requestNode) => {
      const client = buildClient({
        linkedTeamsUserAadObjectIds: ['aad-1'],
        requestNode,
      });

      await expect(
        findTeamsMemberConversationReference({
          client,
          workspaceMemberId: WORKSPACE_MEMBER_ID,
        }),
      ).resolves.toBeUndefined();
    },
  );
});
