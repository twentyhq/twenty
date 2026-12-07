import { type MockedResponse } from '@apollo/client/testing';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type InboxPreferenceScope } from 'twenty-shared/ai';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { InboxNotificationPreferences } from '@/settings/experience/components/InboxNotificationPreferences';
import {
  InboxAttentionLevel,
  InboxPreferenceKey,
  type InboxPreferenceInput,
  SetInboxAttentionPreferencesDocument,
} from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { mockedUserData } from '~/testing/mock-data/users';

const buildMemberMutationMock = (
  preferences: InboxPreferenceInput[],
  options: { isRejected?: boolean } = {},
) => {
  const result = jest.fn(() => ({
    data: {
      setInboxAttentionPreferences: {
        __typename: 'UserWorkspace' as const,
        id: 'user-workspace-id',
        inboxAttentionPreferences: {
          __typename: 'InboxAttentionPreferences' as const,
          member: preferences.map((preference) => ({
            __typename: 'InboxPreference' as const,
            ...preference,
          })),
        },
      },
    },
  }));
  const mock: MockedResponse = {
    request: {
      query: SetInboxAttentionPreferencesDocument,
      variables: { input: { preferences } },
    },
    ...(options.isRejected === true
      ? { error: new Error('Server unavailable') }
      : { result }),
  };

  return { mock, result };
};

const renderPreferences = ({
  member,
  mocks = [],
}: {
  member: InboxPreferenceScope;
  mocks?: MockedResponse[];
}) => {
  const Wrapper = getJestMetadataAndApolloMocksWrapper({
    apolloMocks: mocks,
    onInitializeJotaiStore: (store) => {
      store.set(currentUserWorkspaceState.atom, {
        ...mockedUserData.currentUserWorkspace,
        inboxAttentionPreferences: { member },
      });
    },
  });

  render(
    <Wrapper>
      <I18nProvider i18n={i18n}>
        <InboxNotificationPreferences />
      </I18nProvider>
    </Wrapper>,
  );
};

const getBadgeOption = (rowLabel: string, level: string) =>
  within(
    screen.getByRole('radiogroup', { name: `Badge for ${rowLabel}` }),
  ).getByRole('radio', { name: level });

describe('InboxNotificationPreferences', () => {
  beforeAll(() => {
    window.PointerEvent ??= MouseEvent as typeof PointerEvent;
  });

  it('writes the whole member scope in push order when a row changes', async () => {
    const mentionPushMutation = buildMemberMutationMock([
      { key: InboxPreferenceKey.MENTION, badge: null, push: false },
      { key: InboxPreferenceKey.FOLLOWED, badge: null, push: false },
    ]);
    const followedBadgeMutation = buildMemberMutationMock([
      { key: InboxPreferenceKey.MENTION, badge: null, push: false },
      {
        key: InboxPreferenceKey.FOLLOWED,
        badge: InboxAttentionLevel.RED,
        push: false,
      },
    ]);
    renderPreferences({
      member: { FOLLOWED: { push: false } },
      mocks: [mentionPushMutation.mock, followedBadgeMutation.mock],
    });
    const user = userEvent.setup();

    await user.click(screen.getByRole('switch', { name: 'Push for Mentions' }));
    await waitFor(() =>
      expect(mentionPushMutation.result).toHaveBeenCalledTimes(1),
    );

    await user.click(getBadgeOption('Other chats you follow', 'Red'));
    await waitFor(() =>
      expect(followedBadgeMutation.result).toHaveBeenCalledTimes(1),
    );
    expect(getBadgeOption('Other chats you follow', 'Red')).toBeChecked();
    expect(screen.getAllByRole('img', { name: 'Changed' })).toHaveLength(2);
  });

  it('stores nothing for a row set back to its default', async () => {
    const emptyMutation = buildMemberMutationMock([]);
    renderPreferences({
      member: { MENTION: { push: false } },
      mocks: [emptyMutation.mock],
    });
    const user = userEvent.setup();

    await user.click(screen.getByRole('switch', { name: 'Push for Mentions' }));

    await waitFor(() => expect(emptyMutation.result).toHaveBeenCalledTimes(1));
    expect(
      screen.queryByRole('img', { name: 'Changed' }),
    ).not.toBeInTheDocument();
  });

  it('resets every row to the code defaults', async () => {
    const resetMutation = buildMemberMutationMock([]);
    renderPreferences({
      member: { MENTION: { badge: 'GRAY' }, FOLLOWED: { push: false } },
      mocks: [resetMutation.mock],
    });
    const user = userEvent.setup();

    expect(screen.getAllByRole('img', { name: 'Changed' })).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Reset to defaults' }));

    await waitFor(() => expect(resetMutation.result).toHaveBeenCalledTimes(1));
    expect(getBadgeOption('Mentions', 'Red')).toBeChecked();
    expect(
      screen.getByRole('switch', { name: 'Push for Other chats you follow' }),
    ).toBeChecked();
    expect(
      screen.queryByRole('button', { name: 'Reset to defaults' }),
    ).not.toBeInTheDocument();
  });

  it('restores the saved value when the server refuses a change', async () => {
    const refusedMutation = buildMemberMutationMock(
      [{ key: InboxPreferenceKey.DIRECT_MESSAGE, badge: null, push: false }],
      { isRejected: true },
    );
    renderPreferences({ member: {}, mocks: [refusedMutation.mock] });
    const user = userEvent.setup();
    const directMessagePush = screen.getByRole('switch', {
      name: 'Push for Direct messages',
    });

    await user.click(directMessagePush);

    await waitFor(() => expect(directMessagePush).toBeChecked());
  });
});
