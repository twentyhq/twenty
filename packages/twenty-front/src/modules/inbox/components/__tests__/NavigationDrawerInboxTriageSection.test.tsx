import { MockedProvider } from '@apollo/client/testing/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { NavigationDrawerInboxTriageSection } from '@/inbox/components/NavigationDrawerInboxTriageSection';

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

const NO_ATTENTION: InboxAttentionCount = {
  count: 0,
  level: InboxAttentionLevel.NONE,
};

const renderTriage = ({
  triage = NO_ATTENTION,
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
                    threads: [],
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
            <NavigationDrawerInboxTriageSection />
          </MemoryRouter>
        </MockedProvider>
      </I18nProvider>
    </JotaiProvider>,
  );

describe('NavigationDrawerInboxTriageSection', () => {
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
    'counts the chats with %s attention and flags Open',
    async (level, expectedBadgeColor) => {
      renderTriage({ triage: { count: 2, level } });

      expect(await screen.findByText('2')).toHaveAttribute(
        'data-badge-color',
        expectedBadgeColor,
      );
      expect(
        screen.getByRole('button', { name: /^Open\s*, unread/ }),
      ).toBeVisible();
      expect(screen.getByRole('button', { name: 'Snoozed' })).toBeVisible();
      expect(screen.getByRole('button', { name: 'Done' })).toBeVisible();
    },
  );

  it('shows Open as read without a count when nothing needs attention', async () => {
    renderTriage();

    expect(await screen.findByRole('button', { name: 'Open' })).toBeVisible();
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('keeps Open, Snoozed and Done in navigation', () => {
    renderTriage();

    expect(screen.getByRole('button', { name: 'Open' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Snoozed' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Done' })).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Needs input' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Assigned' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Mentions' }),
    ).not.toBeInTheDocument();
  });
});
