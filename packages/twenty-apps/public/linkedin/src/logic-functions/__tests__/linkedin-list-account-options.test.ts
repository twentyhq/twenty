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
const CALL_TO_ACTION = {
  label: 'Add account',
  target: '/settings/app-preferences/linkedin-application',
};

describe('linkedinListAccountOptionsHandler', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('APPLICATION_ID', 'linkedin-application');
    mocks.listConnections.mockResolvedValue([CONNECTION]);
  });

  it('returns the only account as the default, without connection credentials', async () => {
    expect(await linkedinListAccountOptionsHandler({}, CONTEXT)).toEqual({
      options: [
        { value: 'my-account', label: 'Ada LinkedIn', isDefault: true },
      ],
      callToAction: CALL_TO_ACTION,
    });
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

    expect(await linkedinListAccountOptionsHandler({}, CONTEXT)).toEqual({
      options: [
        { value: 'my-account', label: 'Ada LinkedIn' },
        { value: 'second-account', label: 'Work LinkedIn' },
      ],
      callToAction: CALL_TO_ACTION,
    });
  });

  it('does not trust an owner supplied in the step input', async () => {
    expect(
      await linkedinListAccountOptionsHandler(
        { userWorkspaceId: 'grace-member', connectedAccountId: 'other-member' },
        CONTEXT,
      ),
    ).toEqual({
      options: [
        { value: 'my-account', label: 'Ada LinkedIn', isDefault: true },
      ],
      callToAction: CALL_TO_ACTION,
    });
  });

  it('returns no accounts without a requesting member', async () => {
    expect(
      await linkedinListAccountOptionsHandler({}, { userWorkspaceId: null }),
    ).toEqual({ options: [], callToAction: CALL_TO_ACTION });
    expect(mocks.listConnections).not.toHaveBeenCalled();
  });

  it('still links to the app preferences when the member has not connected LinkedIn', async () => {
    mocks.listConnections.mockResolvedValue([]);

    expect(await linkedinListAccountOptionsHandler({}, CONTEXT)).toEqual({
      options: [],
      callToAction: CALL_TO_ACTION,
    });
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
