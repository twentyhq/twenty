import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ listConnections: vi.fn() }));

vi.mock('twenty-sdk/logic-function', () => ({
  listConnections: mocks.listConnections,
}));

const { linkedinListAccountOptionsHandler } =
  await import('src/logic-functions/linkedin-list-account-options');

const CONNECTION = {
  id: 'my-account',
  name: 'Ada LinkedIn',
  scope: 'USER',
  userWorkspaceId: 'ada-member',
  accessToken: 'must-not-be-returned',
};
const CONTEXT = { userWorkspaceId: CONNECTION.userWorkspaceId };

describe('linkedinListAccountOptionsHandler', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.listConnections.mockResolvedValue([CONNECTION]);
  });

  it('returns the only account as the default, without connection credentials', async () => {
    expect(await linkedinListAccountOptionsHandler({}, CONTEXT)).toEqual([
      { value: 'my-account', label: 'Ada LinkedIn', isDefault: true },
    ]);
    expect(mocks.listConnections).toHaveBeenCalledExactlyOnceWith({
      providerName: 'linkedin',
    });
  });

  it('lists all personal accounts of the editing member in name order, without a default', async () => {
    mocks.listConnections.mockResolvedValue([
      { ...CONNECTION, id: 'second-account', name: 'Work LinkedIn' },
      { ...CONNECTION, id: 'other-member', userWorkspaceId: 'grace-member' },
      { ...CONNECTION, id: 'workspace-account', scope: 'WORKSPACE' },
      CONNECTION,
    ]);

    expect(await linkedinListAccountOptionsHandler({}, CONTEXT)).toEqual([
      { value: 'my-account', label: 'Ada LinkedIn' },
      { value: 'second-account', label: 'Work LinkedIn' },
    ]);
  });

  it('does not trust an owner supplied in the step input', async () => {
    expect(
      await linkedinListAccountOptionsHandler(
        { userWorkspaceId: 'grace-member', connectedAccountId: 'other-member' },
        CONTEXT,
      ),
    ).toEqual([
      { value: 'my-account', label: 'Ada LinkedIn', isDefault: true },
    ]);
  });

  it('returns no accounts without a requesting member', async () => {
    expect(
      await linkedinListAccountOptionsHandler({}, { userWorkspaceId: null }),
    ).toEqual([]);
    expect(mocks.listConnections).not.toHaveBeenCalled();
  });

  it('returns no options when the member has not connected LinkedIn', async () => {
    mocks.listConnections.mockResolvedValue([]);

    expect(await linkedinListAccountOptionsHandler({}, CONTEXT)).toEqual([]);
  });

  it('propagates connection lookup errors to the workflow editor', async () => {
    mocks.listConnections.mockRejectedValue(
      new Error('Connection lookup failed'),
    );

    await expect(
      linkedinListAccountOptionsHandler({}, CONTEXT),
    ).rejects.toThrow('Connection lookup failed');
  });
});
