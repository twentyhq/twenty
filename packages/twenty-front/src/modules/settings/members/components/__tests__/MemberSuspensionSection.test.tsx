import { InMemoryCache } from '@apollo/client';
import { MockedProvider } from '@apollo/client/testing/react';
import { type MockedResponse } from '@apollo/client/testing';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ThemeProvider } from 'twenty-ui/theme';

import { MemberSuspensionSection } from '@/settings/members/components/MemberSuspensionSection';
import { useSuspendedUserIds } from '@/settings/members/hooks/useSuspendedUserIds';
import {
  ReactivateWorkspaceMemberDocument,
  SuspendedUserWorkspacesDocument,
  SuspendWorkspaceMemberDocument,
} from '~/generated-metadata/graphql';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const enqueueToast = jest.fn();

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast }),
}));

dynamicActivate(SOURCE_LOCALE);

const USER_ID = '20202020-3957-4908-9c36-2929a23f8357';
const WORKSPACE_MEMBER_ID = '20202020-77d5-4cb6-b60a-f4a835a85d61';
const SUSPENDED_USER_WORKSPACE = {
  __typename: 'UserWorkspace',
  id: '20202020-e10a-4c27-a90b-b08c57b02d45',
  userId: USER_ID,
  suspendedAt: '2027-01-01T00:00:00.000Z',
};

const suspendedMembersMock = (isSuspended: boolean): MockedResponse => ({
  request: { query: SuspendedUserWorkspacesDocument },
  result: {
    data: {
      suspendedUserWorkspaces: isSuspended ? [SUSPENDED_USER_WORKSPACE] : [],
    },
  },
});

const suspendRequest = {
  query: SuspendWorkspaceMemberDocument,
  variables: { workspaceMemberId: WORKSPACE_MEMBER_ID },
};

const MemberPage = () => {
  const { suspendedUserIds } = useSuspendedUserIds();

  return (
    suspendedUserIds && (
      <MemberSuspensionSection
        workspaceMemberId={WORKSPACE_MEMBER_ID}
        memberName="Jony Ive"
        isSuspended={suspendedUserIds.includes(USER_ID)}
      />
    )
  );
};

const renderPage = (mocks: MockedResponse[]) =>
  render(
    <Provider store={createStore()}>
      <MockedProvider mocks={mocks} cache={new InMemoryCache()}>
        <ThemeProvider colorScheme="light">
          <I18nProvider i18n={i18n}>
            <MemberPage />
          </I18nProvider>
        </ThemeProvider>
      </MockedProvider>
    </Provider>,
  );

const confirmSuspension = async () => {
  await userEvent.click(await screen.findByRole('button', { name: 'Suspend' }));
  expect(
    await screen.findByText(
      /connected apps will be disconnected.*records, role and synced emails are kept/,
    ),
  ).toBeInTheDocument();
  await userEvent.click(
    await screen.findByRole('button', { name: 'Suspend member' }),
  );
};

beforeEach(() => jest.clearAllMocks());

it('suspends the member only after confirming', async () => {
  renderPage([
    suspendedMembersMock(false),
    {
      request: suspendRequest,
      result: { data: { suspendWorkspaceMember: SUSPENDED_USER_WORKSPACE } },
    },
    suspendedMembersMock(true),
  ]);

  await confirmSuspension();

  expect(await screen.findByText('Suspended')).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Reactivate' }),
  ).toBeInTheDocument();
});

it('reactivates a suspended member', async () => {
  renderPage([
    suspendedMembersMock(true),
    {
      request: {
        query: ReactivateWorkspaceMemberDocument,
        variables: { workspaceMemberId: WORKSPACE_MEMBER_ID },
      },
      result: {
        data: {
          reactivateWorkspaceMember: {
            ...SUSPENDED_USER_WORKSPACE,
            suspendedAt: null,
          },
        },
      },
    },
    suspendedMembersMock(false),
  ]);

  await userEvent.click(
    await screen.findByRole('button', { name: 'Reactivate' }),
  );

  expect(
    await screen.findByRole('button', { name: 'Suspend' }),
  ).toBeInTheDocument();
  expect(screen.queryByText('Suspended')).not.toBeInTheDocument();
});

it('keeps the member active and says why when the server refuses', async () => {
  renderPage([
    suspendedMembersMock(false),
    {
      request: suspendRequest,
      result: {
        errors: [
          {
            message: 'Cannot suspend the last active admin of a workspace',
            extensions: {
              userFriendlyMessage: 'You cannot suspend the last active admin.',
            },
          },
        ],
      },
    },
  ]);

  await confirmSuspension();

  await waitFor(() =>
    expect(enqueueToast).toHaveBeenCalledWith(
      expect.objectContaining({
        children: 'You cannot suspend the last active admin.',
      }),
    ),
  );
  expect(enqueueToast).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Suspend' })).toBeInTheDocument();
});
