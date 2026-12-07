// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TeamsUserLinksSettings } from 'src/features/chat/front-components/TeamsUserLinksSettings';
import { type TeamsDirectoryMatchResult } from 'src/features/chat/logic-functions/types/teams-directory-match.type';
import { type TeamsUserSearchOption } from 'src/features/chat/logic-functions/types/teams-user-search-option.type';

type WorkspaceMemberFixture = {
  id: string;
  name: { firstName: string; lastName: string };
  userEmail: string;
};

const {
  restGetMock,
  restPostMock,
  enqueueSnackbarMock,
  hasRolesPermissionMock,
} = vi.hoisted(() => ({
  restGetMock: vi.fn(),
  restPostMock: vi.fn(),
  enqueueSnackbarMock: vi.fn(),
  hasRolesPermissionMock: vi.fn(),
}));

vi.mock('twenty-sdk/front-component', () => ({
  enqueueSnackbar: enqueueSnackbarMock,
  useTranslate: () => ({
    t: (message: string, values?: Record<string, string>) =>
      message.replace(/\{(\w+)\}/g, (_, key: string) => values?.[key] ?? ''),
  }),
}));

vi.mock('twenty-client-sdk/rest', () => ({
  RestApiClient: class {
    get = restGetMock;
    post = restPostMock;
  },
}));

vi.mock(
  'src/features/chat/logic-functions/utils/current-user-has-roles-permission',
  () => ({ currentUserHasRolesPermission: hasRolesPermissionMock }),
);

const SUCCESSFUL_MATCH_RESULT: TeamsDirectoryMatchResult = {
  success: true,
  message: 'Matched 1 Teams user by email.',
  linkedCount: 1,
  alreadyLinkedCount: 0,
  unmatchedCount: 0,
  ambiguousEmailCount: 0,
  failedCount: 0,
  isDirectoryTruncated: false,
};

const setRestResponses = ({
  unlinkedTeamsUsers = [],
  workspaceMembers = [],
  hasAutoMatchFailed = false,
  matchResult = SUCCESSFUL_MATCH_RESULT,
}: {
  unlinkedTeamsUsers?: TeamsUserSearchOption[];
  workspaceMembers?: WorkspaceMemberFixture[];
  hasAutoMatchFailed?: boolean;
  matchResult?: TeamsDirectoryMatchResult;
} = {}) => {
  restGetMock.mockImplementation((path: string) => {
    if (path === '/rest/teamsUserLinks') {
      return Promise.resolve({ data: { teamsUserLinks: [] } });
    }

    if (path === '/rest/workspaceMembers') {
      return Promise.resolve({ data: { workspaceMembers } });
    }

    return Promise.resolve({});
  });

  restPostMock.mockImplementation((path: string) => {
    if (path === '/s/teams-user-links/unlinked') {
      return Promise.resolve({
        success: true,
        teamsUsers: unlinkedTeamsUsers,
        hasMore: false,
        hasAutoMatchFailed,
      });
    }

    if (path === '/s/teams-user-links/match') {
      return Promise.resolve(matchResult);
    }

    if (path === '/s/teams-user-links/set') {
      return Promise.resolve({ success: true, message: 'Linked' });
    }

    return Promise.resolve({ success: true });
  });
};

describe('TeamsUserLinksSettings', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    hasRolesPermissionMock.mockResolvedValue(true);
    setRestResponses();
  });

  afterEach(cleanup);

  it('warns a member without the roles permission and hides the management controls', async () => {
    hasRolesPermissionMock.mockResolvedValue(false);

    render(<TeamsUserLinksSettings />);

    expect(
      await screen.findByText('You need the roles permission'),
    ).toBeTruthy();
    expect(screen.queryByText('Unlinked Teams users')).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Link someone not listed above' }),
    ).toBeNull();
    expect(
      restPostMock.mock.calls.some(
        (call) => call[0] === '/s/teams-user-links/unlinked',
      ),
    ).toBe(false);
  });

  it('lists unlinked directory users and exposes the manual link form for an admin', async () => {
    setRestResponses({
      unlinkedTeamsUsers: [
        {
          teamsUserAadObjectId: 'aad-bob',
          displayName: 'Bob Builder',
          email: 'bob@twenty.com',
        },
      ],
    });

    render(<TeamsUserLinksSettings />);

    expect(await screen.findByText('Bob Builder')).toBeTruthy();
    expect(screen.getByText('Unlinked Teams users')).toBeTruthy();

    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: 'Link someone not listed above' }),
    );

    expect(await screen.findByText('Link a Teams user')).toBeTruthy();
  });

  it('links an unlinked user to a chosen workspace member through the set route', async () => {
    setRestResponses({
      unlinkedTeamsUsers: [
        {
          teamsUserAadObjectId: 'aad-bob',
          displayName: 'Bob Builder',
          email: 'bob@twenty.com',
        },
      ],
      workspaceMembers: [
        {
          id: 'member-1',
          name: { firstName: 'Ada', lastName: 'Lovelace' },
          userEmail: 'ada@twenty.com',
        },
      ],
    });

    render(<TeamsUserLinksSettings />);

    await screen.findByText('Bob Builder');

    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: 'Select the workspace member' }),
    );
    await user.click(await screen.findByText('Ada Lovelace'));
    await user.click(screen.getByRole('button', { name: 'Link' }));

    const setCall = restPostMock.mock.calls.find(
      (call) => call[0] === '/s/teams-user-links/set',
    );

    expect(setCall?.[1]).toEqual({
      workspaceMemberId: 'member-1',
      teamsUserAadObjectId: 'aad-bob',
      name: 'Bob Builder',
      email: 'bob@twenty.com',
    });
    expect(enqueueSnackbarMock).toHaveBeenCalledWith({
      message: 'Linked',
      variant: 'success',
    });
  });

  it('runs the email auto-link from the settings and shows its summary', async () => {
    render(<TeamsUserLinksSettings />);

    const user = userEvent.setup();
    await user.click(
      await screen.findByRole('button', { name: 'Auto-link by email' }),
    );

    expect(
      await screen.findByText('Matched 1 Teams user by email.'),
    ).toBeTruthy();
    expect(
      restPostMock.mock.calls.filter(
        (call) => call[0] === '/s/teams-user-links/match',
      ),
    ).toHaveLength(1);
    expect(
      restPostMock.mock.calls.filter(
        (call) => call[0] === '/s/teams-user-links/unlinked',
      ).length,
    ).toBeGreaterThan(1);
    expect(screen.queryByText('Email auto-link did not finish')).toBeNull();
  });

  it('warns when the last auto-link run did not finish', async () => {
    setRestResponses({ hasAutoMatchFailed: true });

    render(<TeamsUserLinksSettings />);

    expect(
      await screen.findByText('Email auto-link did not finish'),
    ).toBeTruthy();
  });

  it('reports a failed auto-link run as an error', async () => {
    setRestResponses({
      matchResult: {
        success: false,
        message: 'Could not match Teams users',
        error: 'Microsoft Graph request failed (403)',
      },
    });

    render(<TeamsUserLinksSettings />);

    const user = userEvent.setup();
    await user.click(
      await screen.findByRole('button', { name: 'Auto-link by email' }),
    );

    expect(
      await screen.findByText('Email auto-link did not finish'),
    ).toBeTruthy();
    expect(enqueueSnackbarMock).toHaveBeenCalledWith({
      message: 'Microsoft Graph request failed (403)',
      variant: 'error',
    });
  });
});
