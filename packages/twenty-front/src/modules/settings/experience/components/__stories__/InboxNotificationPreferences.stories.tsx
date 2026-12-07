import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { type InboxPreferenceScope } from 'twenty-shared/ai';
import { ComponentDecorator } from 'twenty-ui/testing';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { InboxNotificationPreferences } from '@/settings/experience/components/InboxNotificationPreferences';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  type SetInboxAttentionPreferencesMutation,
  type SetInboxAttentionPreferencesMutationVariables,
} from '~/generated-metadata/graphql';
import { mockedUserData } from '~/testing/mock-data/users';

const saveRequest = fn();

const seedMemberScope = (member: InboxPreferenceScope) =>
  jotaiStore.set(currentUserWorkspaceState.atom, {
    ...mockedUserData.currentUserWorkspace,
    inboxAttentionPreferences: { member },
  });

const meta: Meta<typeof InboxNotificationPreferences> = {
  title: 'Modules/Settings/Experience/InboxNotificationPreferences',
  component: InboxNotificationPreferences,
  decorators: [ComponentDecorator],
  beforeEach: () => {
    saveRequest.mockClear();
    seedMemberScope({});
  },
  parameters: {
    msw: {
      handlers: [
        graphql.mutation<
          SetInboxAttentionPreferencesMutation,
          SetInboxAttentionPreferencesMutationVariables
        >('SetInboxAttentionPreferences', ({ variables }) => {
          saveRequest(variables.input);

          return HttpResponse.json({
            data: {
              setInboxAttentionPreferences: {
                __typename: 'UserWorkspace',
                id: 'user-workspace-id',
                inboxAttentionPreferences: {
                  __typename: 'InboxAttentionPreferences',
                  member: variables.input.preferences.map((preference) => ({
                    __typename: 'InboxPreference',
                    key: preference.key,
                    badge: preference.badge ?? null,
                    push: preference.push ?? null,
                  })),
                },
              },
            },
          });
        }),
      ],
    },
  },
};

export default meta;

export const Default: StoryObj<typeof meta> = {};

export const Customized: StoryObj<typeof meta> = {
  beforeEach: () => {
    seedMemberScope({ MENTION: { badge: 'GRAY' }, FOLLOWED: { push: false } });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getAllByRole('img', { name: 'Changed' })).toHaveLength(
      2,
    );

    await userEvent.click(
      canvas.getByRole('switch', { name: 'Push for Direct messages' }),
    );
    await waitFor(() =>
      expect(saveRequest).toHaveBeenLastCalledWith({
        preferences: [
          { key: 'DIRECT_MESSAGE', badge: null, push: false },
          { key: 'MENTION', badge: 'GRAY', push: null },
          { key: 'FOLLOWED', badge: null, push: false },
        ],
      }),
    );

    await userEvent.click(
      canvas.getByRole('button', { name: 'Reset to defaults' }),
    );
    await waitFor(() =>
      expect(saveRequest).toHaveBeenLastCalledWith({ preferences: [] }),
    );
    await expect(
      canvas.queryByRole('img', { name: 'Changed' }),
    ).not.toBeInTheDocument();
  },
};
