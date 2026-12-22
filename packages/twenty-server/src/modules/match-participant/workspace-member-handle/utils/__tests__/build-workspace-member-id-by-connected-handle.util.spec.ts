import { ConnectedAccountProvider } from 'twenty-shared/types';

import { type ConnectedAccountHandles } from 'src/modules/match-participant/workspace-member-handle/types/connected-account-handles.type';
import { buildWorkspaceMemberIdByConnectedHandle } from 'src/modules/match-participant/workspace-member-handle/utils/build-workspace-member-id-by-connected-handle.util';

const connectedAccount = (
  overrides: Partial<ConnectedAccountHandles>,
): ConnectedAccountHandles => ({
  provider: ConnectedAccountProvider.GOOGLE,
  scope: 'USER',
  userWorkspaceId: 'jane-user-workspace',
  handle: 'jane@side.com',
  handleAliases: null,
  ...overrides,
});

const findOwners = (connectedAccounts: ConnectedAccountHandles[]) =>
  Object.fromEntries(
    buildWorkspaceMemberIdByConnectedHandle({
      connectedAccounts,
      flatWorkspaceMemberMaps: {
        idByUserWorkspaceId: {
          'jane-user-workspace': 'jane',
          'tim-user-workspace': 'tim',
        },
      },
    }),
  );

describe('buildWorkspaceMemberIdByConnectedHandle', () => {
  it('gives an address and its aliases to the member who connected them, whatever their case', () => {
    expect(
      findOwners([
        connectedAccount({
          handle: 'Jane@Side.com',
          handleAliases: ['Alias@side.com'],
        }),
      ]),
    ).toEqual({ 'jane@side.com': 'jane', 'alias@side.com': 'jane' });
  });

  it('keeps the owner when they connected the address twice', () => {
    expect(
      findOwners([
        connectedAccount({}),
        connectedAccount({ provider: ConnectedAccountProvider.MICROSOFT }),
      ]),
    ).toEqual({ 'jane@side.com': 'jane' });
  });

  it.each([
    {
      reason: 'two members connected it',
      connectedAccounts: [
        connectedAccount({}),
        connectedAccount({ userWorkspaceId: 'tim-user-workspace' }),
      ],
    },
    {
      reason: 'another member typed it in as an IMAP account',
      connectedAccounts: [
        connectedAccount({}),
        connectedAccount({
          provider: ConnectedAccountProvider.IMAP_SMTP_CALDAV,
          userWorkspaceId: 'tim-user-workspace',
        }),
      ],
    },
    {
      reason: 'it was only typed in as an IMAP account',
      connectedAccounts: [
        connectedAccount({
          provider: ConnectedAccountProvider.IMAP_SMTP_CALDAV,
        }),
      ],
    },
    {
      reason: 'the workspace shares it',
      connectedAccounts: [
        connectedAccount({}),
        connectedAccount({
          provider: ConnectedAccountProvider.EMAIL_GROUP,
          scope: 'WORKSPACE',
        }),
      ],
    },
    {
      reason: 'it is a role address',
      connectedAccounts: [connectedAccount({ handle: 'support@side.com' })],
    },
    {
      reason: 'its account belongs to nobody in the workspace',
      connectedAccounts: [
        connectedAccount({ userWorkspaceId: 'removed-user-workspace' }),
      ],
    },
  ])('gives an address to nobody when $reason', ({ connectedAccounts }) => {
    expect(findOwners(connectedAccounts)).toEqual({});
    expect(findOwners([...connectedAccounts].reverse())).toEqual({});
  });
});
