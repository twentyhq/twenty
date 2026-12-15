import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import {
  INBOX_PREFERENCE_KEYS,
  type InboxPreferenceScope,
} from 'twenty-shared/ai';
import { ComponentDecorator } from 'twenty-ui/testing';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { InboxNotificationPreviewSwitch } from '@/settings/experience/components/InboxNotificationPreviewSwitch';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  type UpdateInboxNotificationSettingsInput,
  type UserWorkspace,
} from '~/generated-metadata/graphql';
import { mockedUserData } from '~/testing/mock-data/users';

type UpdateInboxNotificationSettingsResponse = {
  updateInboxNotificationSettings: Pick<
    UserWorkspace,
    '__typename' | 'id' | 'isInboxNotificationPreviewEnabled'
  >;
};

const saveRequest = fn();

const seedMemberScope = (member: InboxPreferenceScope) =>
  jotaiStore.set(currentUserWorkspaceState.atom, {
    ...mockedUserData.currentUserWorkspace,
    isInboxNotificationPreviewEnabled: true,
    inboxAttentionPreferences: { member },
  });

const meta: Meta<typeof InboxNotificationPreviewSwitch> = {
  title: 'Modules/Settings/Experience/InboxNotificationPreviewSwitch',
  component: InboxNotificationPreviewSwitch,
  decorators: [ComponentDecorator],
  beforeEach: () => {
    saveRequest.mockClear();
    seedMemberScope({});
  },
  parameters: {
    msw: {
      handlers: [
        graphql.mutation<
          UpdateInboxNotificationSettingsResponse,
          { input: UpdateInboxNotificationSettingsInput }
        >('UpdateInboxNotificationSettings', ({ variables }) => {
          saveRequest(variables.input);

          return HttpResponse.json({
            data: {
              updateInboxNotificationSettings: {
                __typename: 'UserWorkspace',
                id: 'user-workspace-id',
                isInboxNotificationPreviewEnabled:
                  variables.input.isInboxNotificationPreviewEnabled,
              },
            },
          });
        }),
      ],
    },
  },
};

export default meta;

export const Default: StoryObj<typeof meta> = {
  play: async ({ canvasElement }) => {
    const previewSwitch = within(canvasElement).getByRole('switch', {
      name: 'Show message preview',
    });

    await expect(previewSwitch).toBeChecked();

    await userEvent.click(previewSwitch);

    await waitFor(() =>
      expect(saveRequest).toHaveBeenLastCalledWith({
        isInboxNotificationPreviewEnabled: false,
      }),
    );
    await waitFor(() => expect(previewSwitch).not.toBeChecked());
  },
};

export const DisabledWhenEveryPushIsOff: StoryObj<typeof meta> = {
  beforeEach: () => {
    seedMemberScope(
      Object.fromEntries(
        INBOX_PREFERENCE_KEYS.map((key) => [key, { push: false }]),
      ),
    );
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('switch', {
        name: 'Show message preview',
      }),
    ).toHaveAttribute('aria-disabled', 'true');
  },
};
