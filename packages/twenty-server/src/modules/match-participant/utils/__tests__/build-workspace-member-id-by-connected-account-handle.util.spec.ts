import { ConnectedAccountProvider } from 'twenty-shared/types';

import { buildWorkspaceMemberIdByConnectedAccountHandle } from 'src/modules/match-participant/utils/build-workspace-member-id-by-connected-account-handle.util';

const idByUserWorkspaceId = {
  'jane-user-workspace': 'jane',
  'tim-user-workspace': 'tim',
};

describe('buildWorkspaceMemberIdByConnectedAccountHandle', () => {
  it('maps each connected mailbox address to its member, ignoring case', () => {
    const workspaceMemberIdByHandle =
      buildWorkspaceMemberIdByConnectedAccountHandle({
        idByUserWorkspaceId,
        connectedAccounts: [
          {
            provider: ConnectedAccountProvider.GOOGLE,
            userWorkspaceId: 'jane-user-workspace',
            handle: 'Jane@Acme.com',
          },
          {
            provider: ConnectedAccountProvider.MICROSOFT,
            userWorkspaceId: 'jane-user-workspace',
            handle: 'jane@side-project.com',
          },
          {
            provider: ConnectedAccountProvider.GOOGLE,
            userWorkspaceId: 'tim-user-workspace',
            handle: 'tim@acme.com',
          },
        ],
      });

    expect(Object.fromEntries(workspaceMemberIdByHandle)).toEqual({
      'jane@acme.com': 'jane',
      'jane@side-project.com': 'jane',
      'tim@acme.com': 'tim',
    });
  });

  it('leaves out an address that two members connected', () => {
    const workspaceMemberIdByHandle =
      buildWorkspaceMemberIdByConnectedAccountHandle({
        idByUserWorkspaceId,
        connectedAccounts: [
          {
            provider: ConnectedAccountProvider.GOOGLE,
            userWorkspaceId: 'jane-user-workspace',
            handle: 'sales@acme.com',
          },
          {
            provider: ConnectedAccountProvider.MICROSOFT,
            userWorkspaceId: 'tim-user-workspace',
            handle: 'sales@acme.com',
          },
          {
            provider: ConnectedAccountProvider.GOOGLE,
            userWorkspaceId: 'jane-user-workspace',
            handle: 'sales@acme.com',
          },
        ],
      });

    expect(workspaceMemberIdByHandle.size).toBe(0);
  });

  it('leaves out an address that is also a shared inbox', () => {
    const workspaceMemberIdByHandle =
      buildWorkspaceMemberIdByConnectedAccountHandle({
        idByUserWorkspaceId,
        connectedAccounts: [
          {
            provider: ConnectedAccountProvider.GOOGLE,
            userWorkspaceId: 'tim-user-workspace',
            handle: 'support@acme.com',
          },
          {
            provider: ConnectedAccountProvider.EMAIL_GROUP,
            userWorkspaceId: 'jane-user-workspace',
            handle: 'Support@acme.com',
          },
        ],
      });

    expect(workspaceMemberIdByHandle.size).toBe(0);
  });

  it('leaves out a mailbox whose owner is no longer a member', () => {
    const workspaceMemberIdByHandle =
      buildWorkspaceMemberIdByConnectedAccountHandle({
        idByUserWorkspaceId,
        connectedAccounts: [
          {
            provider: ConnectedAccountProvider.GOOGLE,
            userWorkspaceId: 'removed-user-workspace',
            handle: 'former@acme.com',
          },
        ],
      });

    expect(workspaceMemberIdByHandle.size).toBe(0);
  });
});
