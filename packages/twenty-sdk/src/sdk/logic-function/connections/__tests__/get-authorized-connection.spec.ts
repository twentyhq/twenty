import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppConnectionNotAuthorizedError } from '@/sdk/logic-function/connections/errors/app-connection-not-authorized.error';
import { getAuthorizedConnection } from '@/sdk/logic-function/connections/get-authorized-connection';
import { type AppConnection } from '@/sdk/logic-function/connections/types/app-connection.type';

const mocks = vi.hoisted(() => ({ getConnection: vi.fn() }));

vi.mock('@/sdk/logic-function/connections/get-connection', () => ({
  getConnection: mocks.getConnection,
}));

const MARTIN_CONNECTION: AppConnection = {
  id: 'connection-martin',
  providerName: 'linkedin',
  name: 'Martin',
  handle: 'martin',
  externalAccountId: 'acc_martin',
  scope: 'USER',
  visibility: 'user',
  userWorkspaceId: 'uws-martin',
  workspaceMemberId: 'wm-martin',
  providerType: 'custom',
  accessToken: null,
  scopes: [],
  authFailedAt: null,
  authFailedReason: null,
};

describe('getAuthorizedConnection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getConnection.mockResolvedValue(MARTIN_CONNECTION);
  });

  it('returns a connection the server authorized for the run', async () => {
    await expect(
      getAuthorizedConnection({
        connectionId: 'connection-martin',
        context: {
          userWorkspaceId: null,
          authorizedConnectionIds: ['connection-martin'],
        },
      }),
    ).resolves.toBe(MARTIN_CONNECTION);
  });

  it('returns the personal connection of the member running the function', async () => {
    await expect(
      getAuthorizedConnection({
        connectionId: 'connection-martin',
        context: { userWorkspaceId: 'uws-martin', authorizedConnectionIds: [] },
      }),
    ).resolves.toBe(MARTIN_CONNECTION);
  });

  it('returns a connection shared with the workspace', async () => {
    mocks.getConnection.mockResolvedValue({
      ...MARTIN_CONNECTION,
      scope: 'WORKSPACE',
      visibility: 'workspace',
    });

    await expect(
      getAuthorizedConnection({
        connectionId: 'connection-martin',
        context: { userWorkspaceId: null, authorizedConnectionIds: [] },
      }),
    ).resolves.toMatchObject({ scope: 'WORKSPACE' });
  });

  it("refuses another member's personal connection", async () => {
    await expect(
      getAuthorizedConnection({
        connectionId: 'connection-martin',
        context: { userWorkspaceId: 'uws-bob', authorizedConnectionIds: [] },
      }),
    ).rejects.toBeInstanceOf(AppConnectionNotAuthorizedError);
  });
});
