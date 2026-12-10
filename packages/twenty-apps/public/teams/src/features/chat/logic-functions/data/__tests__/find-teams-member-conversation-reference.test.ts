import { isDefined } from 'twenty-sdk/utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { findTeamsMemberConversationReference } from 'src/features/chat/logic-functions/data/find-teams-member-conversation-reference';
import { buildTeamsTenantKvKey } from 'src/features/chat/logic-functions/utils/build-teams-tenant-kv-key';

const { kvStore } = vi.hoisted(() => ({
  kvStore: new Map<string, string>(),
}));

vi.mock('twenty-sdk/logic-function', () => ({
  kv: { get: async (key: string) => kvStore.get(key) ?? null },
}));

const WORKSPACE_ID = 'workspace-1';
const OTHER_WORKSPACE_ID = 'workspace-2';
const WORKSPACE_MEMBER_ID = 'workspace-member-1';
const TENANT_ID = 'tenant-1';
const RELEASED_TENANT_ID = 'tenant-released';
const OTHER_WORKSPACE_TENANT_ID = 'tenant-of-other-workspace';
const SERVICE_URL = 'https://smba.trafficmanager.net/amer/';
const CONVERSATION_ID = 'a:personal-conversation';
const STORED_SERVICE_URL = 'https://smba.trafficmanager.net/emea';
const STORED_CONVERSATION_ID = 'a:stored-personal-conversation';

type LinkNode = {
  teamsTenantId: string | null;
  teamsUserAadObjectId: string | null;
  personalServiceUrl?: string | null;
  personalConversationId?: string | null;
};

const buildClient = ({
  linkNodes,
  requestNode,
}: {
  linkNodes: LinkNode[];
  requestNode?: {
    teamsServiceUrl: string | null;
    teamsConversationId: string | null;
  };
}) => ({
  query: vi
    .fn()
    .mockResolvedValueOnce({
      teamsUserLinks: { edges: linkNodes.map((node) => ({ node })) },
    })
    .mockResolvedValueOnce({
      teamsAssistantRequests: {
        edges: isDefined(requestNode) ? [{ node: requestNode }] : [],
      },
    }),
});

const findReference = (client: ReturnType<typeof buildClient>) =>
  findTeamsMemberConversationReference({
    client,
    workspaceMemberId: WORKSPACE_MEMBER_ID,
    workspaceId: WORKSPACE_ID,
  });

describe('findTeamsMemberConversationReference', () => {
  beforeEach(() => {
    kvStore.clear();
    kvStore.set(buildTeamsTenantKvKey(TENANT_ID), WORKSPACE_ID);
    kvStore.set(
      buildTeamsTenantKvKey(OTHER_WORKSPACE_TENANT_ID),
      OTHER_WORKSPACE_ID,
    );
  });

  it('should return the latest personal chat of the linked accounts in tenants this workspace holds', async () => {
    const client = buildClient({
      linkNodes: [
        { teamsTenantId: TENANT_ID, teamsUserAadObjectId: 'aad-1' },
        { teamsTenantId: TENANT_ID, teamsUserAadObjectId: null },
        { teamsTenantId: RELEASED_TENANT_ID, teamsUserAadObjectId: 'aad-2' },
        {
          teamsTenantId: OTHER_WORKSPACE_TENANT_ID,
          teamsUserAadObjectId: 'aad-3',
        },
        { teamsTenantId: TENANT_ID, teamsUserAadObjectId: 'aad-4' },
      ],
      requestNode: {
        teamsServiceUrl: SERVICE_URL,
        teamsConversationId: CONVERSATION_ID,
      },
    });

    await expect(findReference(client)).resolves.toEqual({
      serviceUrl: SERVICE_URL,
      conversationId: CONVERSATION_ID,
    });
    expect(client.query).toHaveBeenNthCalledWith(1, {
      teamsUserLinks: expect.objectContaining({
        __args: {
          filter: { workspaceMemberId: { eq: WORKSPACE_MEMBER_ID } },
          orderBy: [{ updatedAt: 'DescNullsLast' }],
        },
      }),
    });
    expect(client.query).toHaveBeenNthCalledWith(2, {
      teamsAssistantRequests: expect.objectContaining({
        __args: {
          filter: {
            and: [
              { teamsConversationType: { eq: 'personal' } },
              {
                or: [
                  {
                    teamsTenantId: { eq: TENANT_ID },
                    teamsUserAadObjectId: { eq: 'aad-1' },
                  },
                  {
                    teamsTenantId: { eq: TENANT_ID },
                    teamsUserAadObjectId: { eq: 'aad-4' },
                  },
                ],
              },
            ],
          },
          orderBy: [{ createdAt: 'DescNullsLast' }],
          first: 1,
        },
      }),
    });
  });

  it('should prefer the durable reference stored on a reachable link without querying requests', async () => {
    const client = buildClient({
      linkNodes: [
        {
          teamsTenantId: TENANT_ID,
          teamsUserAadObjectId: 'aad-1',
          personalServiceUrl: STORED_SERVICE_URL,
          personalConversationId: STORED_CONVERSATION_ID,
        },
      ],
    });

    await expect(findReference(client)).resolves.toEqual({
      serviceUrl: STORED_SERVICE_URL,
      conversationId: STORED_CONVERSATION_ID,
    });
    expect(client.query).toHaveBeenCalledTimes(1);
  });

  it('should ignore a durable reference stored on a released tenant and fall back to the latest request', async () => {
    const client = buildClient({
      linkNodes: [
        {
          teamsTenantId: RELEASED_TENANT_ID,
          teamsUserAadObjectId: 'aad-2',
          personalServiceUrl: STORED_SERVICE_URL,
          personalConversationId: STORED_CONVERSATION_ID,
        },
        { teamsTenantId: TENANT_ID, teamsUserAadObjectId: 'aad-1' },
      ],
      requestNode: {
        teamsServiceUrl: SERVICE_URL,
        teamsConversationId: CONVERSATION_ID,
      },
    });

    await expect(findReference(client)).resolves.toEqual({
      serviceUrl: SERVICE_URL,
      conversationId: CONVERSATION_ID,
    });
    expect(client.query).toHaveBeenCalledTimes(2);
  });

  it('should ignore a link with only one stored field and fall back to the latest request', async () => {
    const client = buildClient({
      linkNodes: [
        {
          teamsTenantId: TENANT_ID,
          teamsUserAadObjectId: 'aad-1',
          personalServiceUrl: STORED_SERVICE_URL,
          personalConversationId: null,
        },
      ],
      requestNode: {
        teamsServiceUrl: SERVICE_URL,
        teamsConversationId: CONVERSATION_ID,
      },
    });

    await expect(findReference(client)).resolves.toEqual({
      serviceUrl: SERVICE_URL,
      conversationId: CONVERSATION_ID,
    });
    expect(client.query).toHaveBeenCalledTimes(2);
  });

  it('should return the stored reference from the first reachable link when several are stored', async () => {
    const client = buildClient({
      linkNodes: [
        {
          teamsTenantId: TENANT_ID,
          teamsUserAadObjectId: 'aad-1',
          personalServiceUrl: STORED_SERVICE_URL,
          personalConversationId: STORED_CONVERSATION_ID,
        },
        {
          teamsTenantId: TENANT_ID,
          teamsUserAadObjectId: 'aad-4',
          personalServiceUrl: SERVICE_URL,
          personalConversationId: CONVERSATION_ID,
        },
      ],
    });

    await expect(findReference(client)).resolves.toEqual({
      serviceUrl: STORED_SERVICE_URL,
      conversationId: STORED_CONVERSATION_ID,
    });
    expect(client.query).toHaveBeenCalledTimes(1);
    expect(client.query).toHaveBeenNthCalledWith(1, {
      teamsUserLinks: expect.objectContaining({
        __args: {
          filter: { workspaceMemberId: { eq: WORKSPACE_MEMBER_ID } },
          orderBy: [{ updatedAt: 'DescNullsLast' }],
        },
      }),
    });
  });

  it('should fall back to the latest request when a reachable link has no stored reference', async () => {
    const client = buildClient({
      linkNodes: [
        {
          teamsTenantId: TENANT_ID,
          teamsUserAadObjectId: 'aad-1',
          personalServiceUrl: null,
          personalConversationId: null,
        },
      ],
      requestNode: {
        teamsServiceUrl: SERVICE_URL,
        teamsConversationId: CONVERSATION_ID,
      },
    });

    await expect(findReference(client)).resolves.toEqual({
      serviceUrl: SERVICE_URL,
      conversationId: CONVERSATION_ID,
    });
    expect(client.query).toHaveBeenCalledTimes(2);
  });

  it('should not look for a chat when the member has no linked Teams account', async () => {
    const client = buildClient({ linkNodes: [] });

    await expect(findReference(client)).resolves.toBeUndefined();
    expect(client.query).toHaveBeenCalledTimes(1);
  });

  it('should not look for a chat when no linked tenant is held by this workspace', async () => {
    const client = buildClient({
      linkNodes: [
        { teamsTenantId: RELEASED_TENANT_ID, teamsUserAadObjectId: 'aad-1' },
        {
          teamsTenantId: OTHER_WORKSPACE_TENANT_ID,
          teamsUserAadObjectId: 'aad-2',
        },
      ],
    });

    await expect(findReference(client)).resolves.toBeUndefined();
    expect(client.query).toHaveBeenCalledTimes(1);
  });
});
