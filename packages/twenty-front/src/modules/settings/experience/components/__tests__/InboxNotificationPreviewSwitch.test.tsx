import { type MockedResponse } from '@apollo/client/testing';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  INBOX_PREFERENCE_KEYS,
  type InboxPreferenceScope,
} from 'twenty-shared/ai';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { InboxNotificationPreviewSwitch } from '@/settings/experience/components/InboxNotificationPreviewSwitch';
import { UPDATE_INBOX_NOTIFICATION_SETTINGS } from '@/web-push/graphql/mutations/updateInboxNotificationSettings';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { mockedUserData } from '~/testing/mock-data/users';

const buildPreviewMutationMock = (
  isInboxNotificationPreviewEnabled: boolean,
) => {
  const result = jest.fn(() => ({
    data: {
      updateInboxNotificationSettings: {
        __typename: 'UserWorkspace' as const,
        id: 'user-workspace-id',
        isInboxNotificationPreviewEnabled,
      },
    },
  }));
  const mock: MockedResponse = {
    request: {
      query: UPDATE_INBOX_NOTIFICATION_SETTINGS,
      variables: { input: { isInboxNotificationPreviewEnabled } },
    },
    result,
  };

  return { mock, result };
};

const renderPreviewSwitch = ({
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
        isInboxNotificationPreviewEnabled: true,
        inboxAttentionPreferences: { member },
      });
    },
  });

  render(
    <Wrapper>
      <I18nProvider i18n={i18n}>
        <InboxNotificationPreviewSwitch />
      </I18nProvider>
    </Wrapper>,
  );
};

describe('InboxNotificationPreviewSwitch', () => {
  beforeAll(() => {
    window.PointerEvent ??= MouseEvent as typeof PointerEvent;
  });

  it('saves only the preview flag when it changes', async () => {
    const previewMutation = buildPreviewMutationMock(false);
    renderPreviewSwitch({ member: {}, mocks: [previewMutation.mock] });
    const user = userEvent.setup();
    const previewSwitch = screen.getByRole('switch', {
      name: 'Show message preview',
    });

    await user.click(previewSwitch);

    await waitFor(() =>
      expect(previewMutation.result).toHaveBeenCalledTimes(1),
    );
    expect(previewSwitch).not.toBeChecked();
  });

  it('is disabled when every push is off', () => {
    renderPreviewSwitch({
      member: Object.fromEntries(
        INBOX_PREFERENCE_KEYS.map((key) => [key, { push: false }]),
      ),
    });

    expect(
      screen.getByRole('switch', { name: 'Show message preview' }),
    ).toHaveAttribute('aria-disabled', 'true');
  });
});
