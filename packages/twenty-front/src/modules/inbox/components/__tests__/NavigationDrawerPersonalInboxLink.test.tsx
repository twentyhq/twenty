import { MockedProvider } from '@apollo/client/testing/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ToastProvider } from 'twenty-ui/components/feedback';

import { NavigationDrawerPersonalInboxLink } from '@/inbox/components/NavigationDrawerPersonalInboxLink';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { type InboxAttentionCount } from '@/inbox/types/InboxAttentionCount';
import {
  FeatureFlagKey,
  GetInboxAttentionDocument,
  InboxAttentionLevel,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { messages } from '~/locales/generated/en';
import {
  mockCurrentWorkspace,
  mockedUserData,
} from '~/testing/mock-data/users';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const EMPTY_INBOX_ATTENTION: InboxAttentionCount = {
  count: 0,
  level: InboxAttentionLevel.NONE,
};

const renderPersonalInboxLink = ({
  triage = EMPTY_INBOX_ATTENTION,
}: {
  triage?: InboxAttentionCount;
} = {}) =>
  render(
    <JotaiProvider store={jotaiStore}>
      <I18nProvider i18n={i18n}>
        <MockedProvider
          mocks={[
            {
              request: { query: GetInboxAttentionDocument },
              delay: 0,
              result: {
                data: {
                  inboxAttention: {
                    __typename: 'InboxAttention',
                    total: { __typename: 'InboxAttentionCount', ...triage },
                    triage: { __typename: 'InboxAttentionCount', ...triage },
                    channels: [],
                    directMessages: [],
                    triageCounts: {
                      __typename: 'InboxTriageCounts',
                      openCount: 0,
                      needsInputCount: 0,
                      mentionedCount: 0,
                      assignedToMeCount: 0,
                      assignedCount: 0,
                      unassignedCount: 0,
                    },
                  },
                },
              },
            },
          ]}
        >
          <MemoryRouter initialEntries={['/inbox']}>
            <ToastProvider>
              <NavigationDrawerPersonalInboxLink />
            </ToastProvider>
          </MemoryRouter>
        </MockedProvider>
      </I18nProvider>
    </JotaiProvider>,
  );

describe('NavigationDrawerPersonalInboxLink', () => {
  beforeEach(() => {
    localStorage.clear();
    resetJotaiStore();

    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      featureFlags: [
        ...mockCurrentWorkspace.featureFlags,
        { key: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED, value: true },
      ],
    });
    jotaiStore.set(currentUserWorkspaceState.atom, {
      ...mockedUserData.currentUserWorkspace,
      permissionFlags: [PermissionFlagType.AI],
    });
  });

  it.each([
    [InboxAttentionLevel.RED, 'red'],
    [InboxAttentionLevel.GRAY, 'tertiary'],
  ] as const)(
    'counts the chats with %s attention and flags Inbox',
    async (level, expectedBadgeColor) => {
      renderPersonalInboxLink({ triage: { count: 2, level } });

      expect(await screen.findByText('2')).toHaveAttribute(
        'data-badge-color',
        expectedBadgeColor,
      );
      expect(
        screen.getByRole('button', { name: /^Inbox\s*, unread/ }),
      ).toBeVisible();
      expect(screen.getAllByRole('button')).toHaveLength(1);
    },
  );

  it('shows Inbox as read without a count when nothing needs attention', async () => {
    renderPersonalInboxLink();

    expect(await screen.findByRole('button', { name: 'Inbox' })).toBeVisible();
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });
});
