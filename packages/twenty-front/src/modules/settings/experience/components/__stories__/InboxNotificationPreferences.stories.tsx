import { type Meta, type StoryObj } from '@storybook/react-vite';
import { delay, graphql, type GraphQLResponseBody, HttpResponse } from 'msw';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { type InboxPreferenceScope } from 'twenty-shared/ai';
import { Toaster } from 'twenty-ui/components/feedback';
import { ComponentDecorator } from 'twenty-ui/testing';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { InboxNotificationPreferences } from '@/settings/experience/components/InboxNotificationPreferences';
import { pendingInboxMemberPreferencesState } from '@/settings/experience/states/pendingInboxMemberPreferencesState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  type SetInboxAttentionPreferencesMutation,
  type SetInboxAttentionPreferencesMutationVariables,
} from '~/generated-metadata/graphql';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { mockedUserData } from '~/testing/mock-data/users';

const FIRST_SAVE_DELAY_MS = 1000;
const REFUSED_SAVE_MESSAGE = 'Preferences could not be saved';

const saveRequest = fn();

const seedMemberScope = (member: InboxPreferenceScope) =>
  jotaiStore.set(currentUserWorkspaceState.atom, {
    ...mockedUserData.currentUserWorkspace,
    inboxAttentionPreferences: { member },
  });

type SaveResponseBody =
  GraphQLResponseBody<SetInboxAttentionPreferencesMutation>;

const buildSavedResponse = (
  input: SetInboxAttentionPreferencesMutationVariables['input'],
) =>
  HttpResponse.json<SaveResponseBody>({
    data: {
      setInboxAttentionPreferences: {
        __typename: 'UserWorkspace' as const,
        id: 'user-workspace-id',
        inboxAttentionPreferences: {
          __typename: 'InboxAttentionPreferences' as const,
          member: input.preferences.map((preference) => ({
            __typename: 'InboxPreference' as const,
            key: preference.key,
            badge: preference.badge ?? null,
            push: preference.push ?? null,
          })),
        },
      },
    },
  });

const buildRefusedResponse = () =>
  HttpResponse.json<SaveResponseBody>({
    errors: [
      {
        message: 'Server unavailable',
        extensions: { userFriendlyMessage: REFUSED_SAVE_MESSAGE },
      },
    ],
  });

const buildSaveHandler = ({
  isFirstSaveSlow = false,
  isFirstSaveRefused = false,
}: {
  isFirstSaveSlow?: boolean;
  isFirstSaveRefused?: boolean;
} = {}) =>
  graphql.mutation<
    SetInboxAttentionPreferencesMutation,
    SetInboxAttentionPreferencesMutationVariables
  >('SetInboxAttentionPreferences', async ({ variables }) => {
    saveRequest(variables.input);

    const isFirstSave = saveRequest.mock.calls.length === 1;

    if (isFirstSave && isFirstSaveSlow) {
      await delay(FIRST_SAVE_DELAY_MS);
    }

    return isFirstSave && isFirstSaveRefused
      ? buildRefusedResponse()
      : buildSavedResponse(variables.input);
  });

const getPushSwitch = ({
  canvasElement,
  rowLabel,
}: {
  canvasElement: HTMLElement;
  rowLabel: string;
}) =>
  within(canvasElement).getByRole('switch', { name: `Push for ${rowLabel}` });

const getBadgeSelect = ({
  canvasElement,
  rowLabel,
}: {
  canvasElement: HTMLElement;
  rowLabel: string;
}) =>
  within(canvasElement).getByRole('button', {
    name: (accessibleName) =>
      accessibleName.startsWith(`In app for ${rowLabel}`),
  });

const selectBadge = async ({
  canvasElement,
  rowLabel,
  badgeLabel,
}: {
  canvasElement: HTMLElement;
  rowLabel: string;
  badgeLabel: string;
}) => {
  await userEvent.click(getBadgeSelect({ canvasElement, rowLabel }));
  await userEvent.click(
    await within(canvasElement.ownerDocument.body).findByRole('option', {
      name: badgeLabel,
    }),
  );
};

const meta: Meta<typeof InboxNotificationPreferences> = {
  title: 'Modules/Settings/Experience/InboxNotificationPreferences',
  component: InboxNotificationPreferences,
  decorators: [
    (Story) => (
      <>
        <Toaster getToastProps={() => ({ progress: 100 })} />
        <Story />
      </>
    ),
    ComponentDecorator,
    ToastDecorator,
  ],
  beforeEach: () => {
    saveRequest.mockClear();
    jotaiStore.set(pendingInboxMemberPreferencesState.atom, null);
    seedMemberScope({});
  },
  parameters: {
    msw: { handlers: [buildSaveHandler()] },
  },
};

export default meta;

export const Default: StoryObj<typeof meta> = {
  play: async ({ canvasElement }) => {
    await expect(
      getBadgeSelect({ canvasElement, rowLabel: 'Mentions' }),
    ).toHaveTextContent('Red');
    await expect(
      getBadgeSelect({ canvasElement, rowLabel: 'Other chats you follow' }),
    ).toHaveTextContent('Gray');
    await expect(
      within(canvasElement).getAllByRole('switch', { checked: true }),
    ).toHaveLength(5);
  },
};

export const Customized: StoryObj<typeof meta> = {
  beforeEach: () => {
    seedMemberScope({ MENTION: { badge: 'GRAY' }, FOLLOWED: { push: false } });
  },
  play: async ({ canvasElement }) => {
    await expect(
      getBadgeSelect({ canvasElement, rowLabel: 'Mentions' }),
    ).toHaveTextContent('Gray');
    await expect(
      getPushSwitch({ canvasElement, rowLabel: 'Other chats you follow' }),
    ).not.toBeChecked();

    await userEvent.click(
      getPushSwitch({ canvasElement, rowLabel: 'Direct messages' }),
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

    await selectBadge({
      canvasElement,
      rowLabel: 'Mentions',
      badgeLabel: 'Red',
    });
    await waitFor(() =>
      expect(saveRequest).toHaveBeenLastCalledWith({
        preferences: [
          { key: 'DIRECT_MESSAGE', badge: null, push: false },
          { key: 'FOLLOWED', badge: null, push: false },
        ],
      }),
    );
    await expect(
      getBadgeSelect({ canvasElement, rowLabel: 'Mentions' }),
    ).toHaveTextContent('Red');
  },
};

export const RowSetBackToDefault: StoryObj<typeof meta> = {
  beforeEach: () => {
    seedMemberScope({ MENTION: { push: false } });
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      getPushSwitch({ canvasElement, rowLabel: 'Mentions' }),
    );

    await waitFor(() =>
      expect(saveRequest).toHaveBeenLastCalledWith({ preferences: [] }),
    );
    await expect(
      getPushSwitch({ canvasElement, rowLabel: 'Mentions' }),
    ).toBeChecked();
  },
};

export const RefusedSave: StoryObj<typeof meta> = {
  parameters: {
    msw: { handlers: [buildSaveHandler({ isFirstSaveRefused: true })] },
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      getPushSwitch({ canvasElement, rowLabel: 'Direct messages' }),
    );

    await screen.findByText(REFUSED_SAVE_MESSAGE);
    await expect(
      getPushSwitch({ canvasElement, rowLabel: 'Direct messages' }),
    ).toBeChecked();
  },
};

export const RefusedSaveWithChangeDuringSave: StoryObj<typeof meta> = {
  parameters: {
    msw: {
      handlers: [
        buildSaveHandler({ isFirstSaveSlow: true, isFirstSaveRefused: true }),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      getPushSwitch({ canvasElement, rowLabel: 'Direct messages' }),
    );
    await selectBadge({
      canvasElement,
      rowLabel: 'Other chats you follow',
      badgeLabel: 'Red',
    });

    await screen.findByText(REFUSED_SAVE_MESSAGE);
    await expect(saveRequest).toHaveBeenCalledTimes(1);
    await expect(
      getPushSwitch({ canvasElement, rowLabel: 'Direct messages' }),
    ).toBeChecked();
    await expect(
      getBadgeSelect({ canvasElement, rowLabel: 'Other chats you follow' }),
    ).toHaveTextContent('Gray');
  },
};
