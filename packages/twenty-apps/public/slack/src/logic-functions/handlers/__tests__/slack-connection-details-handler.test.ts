import { beforeEach, describe, expect, it, vi } from 'vitest';

import { slackConnectionDetailsHandler } from 'src/logic-functions/handlers/slack-connection-details-handler';

const { kvGetMock } = vi.hoisted(() => ({ kvGetMock: vi.fn() }));

vi.mock('twenty-sdk/logic-function', () => ({ kv: { get: kvGetMock } }));

const mockStoredValues = (storedValues: Record<string, unknown>) =>
  kvGetMock.mockImplementation(
    async (key: string) => storedValues[key] ?? null,
  );

describe('slackConnectionDetailsHandler', () => {
  beforeEach(() => {
    kvGetMock.mockReset();
  });

  it('returns the installed team and a failed roster match', async () => {
    mockStoredValues({
      'slack-connected-account-team:account-1': 'T0INSTALLED',
      'slack-roster-match-run-outcome': { isSuccessful: false },
    });

    await expect(
      slackConnectionDetailsHandler({
        body: { connectedAccountId: 'account-1' },
      }),
    ).resolves.toEqual({
      installedSlackTeamId: 'T0INSTALLED',
      hasRosterMatchFailed: true,
    });
  });

  it('reports nothing when no entry is stored', async () => {
    mockStoredValues({});

    await expect(
      slackConnectionDetailsHandler({
        body: { connectedAccountId: 'account-1' },
      }),
    ).resolves.toEqual({
      installedSlackTeamId: undefined,
      hasRosterMatchFailed: false,
    });
  });

  it('skips the team lookup without a connected account id', async () => {
    mockStoredValues({
      'slack-roster-match-run-outcome': { isSuccessful: true },
    });

    await expect(slackConnectionDetailsHandler({ body: {} })).resolves.toEqual({
      installedSlackTeamId: undefined,
      hasRosterMatchFailed: false,
    });
    expect(kvGetMock).toHaveBeenCalledTimes(1);
  });
});
