import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import {
  RecordShareAccessLevel,
  RecordSharePrincipalType,
  RecordShareRowCause,
  type RecordSharingFieldsFragment,
} from '~/generated-metadata/graphql';

import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { RECORD_SHARE_ACCESS_LEVELS } from '@/object-record/record-sharing/constants/RecordShareAccessLevels';
import { SidePanelShareRecordContent } from '@/side-panel/pages/share-record/components/SidePanelShareRecordContent';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';

const setPrivate = jest.fn();
const setShare = jest.fn();
const removeShare = jest.fn();
const refetch = jest.fn();
const copyToClipboard = jest.fn();

jest.mock('~/hooks/useCopyToClipboard', () => ({
  useCopyToClipboard: () => ({ copyToClipboard }),
}));

type Share = RecordSharingFieldsFragment['shares'][number];

const sharing: RecordSharingFieldsFragment = {
  isShareable: true,
  isPrivate: true,
  canManageSharing: true,
  permissions: {
    canRead: true,
    canUpdate: true,
    canDelete: true,
    canSoftDelete: true,
    __typename: 'RecordPermissionsDTO',
  },
  hasManagedGeneralAccess: false,
  roles: [
    {
      id: 'sales-role',
      label: 'Sales',
      canRead: true,
      canUpdate: true,
      __typename: 'RecordSharingRoleDTO',
    },
  ],
  shares: [],
  __typename: 'RecordSharingDTO',
};

const buildShare = (share: Partial<Share>): Share => ({
  __typename: 'RecordSharingGrantDTO' as const,
  id: 'grant',
  principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
  principalId: 'alice-member',
  principalRoleId: null,
  accessLevel: RecordShareAccessLevel.READ,
  rowCause: RecordShareRowCause.MANUAL,
  ...share,
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>
    <I18nProvider i18n={i18n}>
      <MemoryRouter>{children}</MemoryRouter>
    </I18nProvider>
  </JotaiProvider>
);

const renderSharing = ({
  sharingOverrides = {},
  isLoading = false,
  canAddShares = true,
  isUpgradeRequired = false,
  error,
  getShareNote,
}: {
  sharingOverrides?: Partial<RecordSharingFieldsFragment>;
  isLoading?: boolean;
  canAddShares?: boolean;
  isUpgradeRequired?: boolean;
  error?: Error;
  getShareNote?: (share: { id: string }) => string | undefined;
} = {}) =>
  render(
    <SidePanelShareRecordContent
      recordUrl="https://example.com/record"
      objectLabelPlural="Companies"
      description="Added people get this record."
      readOnlyDescription="Only its creator can change this."
      accessLevels={RECORD_SHARE_ACCESS_LEVELS}
      sharingState={{
        sharing: { ...sharing, ...sharingOverrides },
        setPrivate,
        setShare: canAddShares ? setShare : undefined,
        isUpgradeRequired,
        removeShare,
        refetch,
        loading: isLoading,
        saving: false,
        error,
      }}
      getShareNote={getShareNote}
    />,
    {
      wrapper: Wrapper,
    },
  );

describe('Share record side panel', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    refetch.mockResolvedValue(undefined);
    resetJotaiStore();
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      displayName: 'Acme',
    });
    jotaiStore.set(currentWorkspaceMembersState.atom, [
      {
        id: 'alice-member',
        name: { firstName: 'Alice', lastName: 'Smith' },
        userEmail: 'alice@example.com',
      } as never,
    ]);
  });

  it('shows workspace access managed by an application', async () => {
    renderSharing({ sharingOverrides: { hasManagedGeneralAccess: true } });
    await waitFor(() =>
      expect(
        screen.getByText('Workspace access is also managed by an application.'),
      ).toBeVisible(),
    );
    expect(
      screen.getByRole('button', { name: 'Everyone with access to Companies' }),
    ).toBeVisible();
  });

  it('keeps loaded sharing controls available during a refresh', async () => {
    renderSharing({ isLoading: true });

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Restricted' })).toBeVisible(),
    );
    expect(
      screen.getByRole('searchbox', { name: 'Add people or everyone' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('status', { name: 'Loading sharing settings' }),
    ).toBeNull();
  });

  it('hides management when the server says the viewer cannot manage sharing', async () => {
    renderSharing({
      sharingOverrides: { canManageSharing: false, roles: [] },
    });
    await waitFor(() =>
      expect(
        screen.getByText('Only its creator can change this.'),
      ).toBeVisible(),
    );
    expect(screen.queryByText('General access')).toBeNull();
    expect(
      screen.queryByRole('searchbox', { name: 'Add people or everyone' }),
    ).toBeNull();
    expect(screen.getByText('Copy link')).toBeVisible();
  });

  it('shows application and owner grants without offering to revoke them', async () => {
    renderSharing({
      sharingOverrides: {
        shares: [
          buildShare({
            id: 'owner',
            accessLevel: RecordShareAccessLevel.FULL,
            rowCause: RecordShareRowCause.OWNER,
          }),
          buildShare({
            __typename: 'RecordSharingGrantDTO' as const,
            id: 'app',
            principalType: RecordSharePrincipalType.ROLE,
            principalId: 'sales-role',
            rowCause: RecordShareRowCause.APPLICATION,
          }),
        ],
      },
    });
    await waitFor(() => expect(screen.getByText('Owner')).toBeVisible());
    expect(screen.getByText('Managed access')).toBeVisible();
    expect(screen.queryByRole('button', { name: /Remove/ })).toBeNull();
  });

  it('tells managers what adding people grants', async () => {
    renderSharing();
    await waitFor(() =>
      expect(screen.getByText('Added people get this record.')).toBeVisible(),
    );
  });

  it('only offers to remove shares when the plan does not include sharing', async () => {
    const user = userEvent.setup();

    renderSharing({
      canAddShares: false,
      isUpgradeRequired: true,
      sharingOverrides: { shares: [buildShare({})] },
    });

    expect(
      await screen.findByText(
        'Upgrade to Organization to add people or roles.',
      ),
    ).toBeVisible();
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.getByRole('button', { name: 'Restricted' })).toBeEnabled();

    await user.click(
      screen.getByRole('button', { name: 'Alice Smith Viewer' }),
    );

    expect(
      await screen.findByRole('menuitemradio', { name: 'Editor' }),
    ).toBeDisabled();

    await user.click(screen.getByRole('menuitem', { name: 'Remove access' }));

    expect(removeShare).toHaveBeenCalledWith({
      principal: { workspaceMemberId: 'alice-member' },
    });
    expect(setShare).not.toHaveBeenCalled();
  });

  it('only lets access be removed when shares cannot be added', async () => {
    const user = userEvent.setup();

    renderSharing({
      canAddShares: false,
      sharingOverrides: { shares: [buildShare({})] },
    });

    await user.click(
      await screen.findByRole('button', { name: /Alice Smith/ }),
    );

    const removeAccess = await screen.findByText('Remove access');

    expect(
      screen.getByRole('menuitemradio', { name: 'Editor' }),
    ).toBeDisabled();

    await user.click(removeAccess);

    expect(removeShare).toHaveBeenCalledTimes(1);
    expect(removeShare).toHaveBeenCalledWith({
      principal: { workspaceMemberId: 'alice-member' },
    });
    expect(
      screen.queryByRole('searchbox', { name: 'Add people or everyone' }),
    ).toBeNull();
    expect(
      screen.getByText('You can remove access, but not add people or roles.'),
    ).toBeVisible();
    expect(screen.queryByText(/^Upgrade to/)).toBeNull();
  });

  it('shows the note of the share it belongs to', async () => {
    renderSharing({
      sharingOverrides: {
        shares: [
          buildShare({}),
          buildShare({
            id: 'role-grant',
            principalType: RecordSharePrincipalType.ROLE,
            principalId: 'sales-role',
          }),
        ],
      },
      getShareNote: ({ id }) =>
        id === 'role-grant' ? 'Gets this record only' : undefined,
    });

    expect(await screen.findAllByText('Gets this record only')).toHaveLength(1);
  });
});
