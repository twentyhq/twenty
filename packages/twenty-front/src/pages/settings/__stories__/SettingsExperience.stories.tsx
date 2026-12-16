import { type Meta, type StoryObj } from '@storybook/react-vite';
import { HttpResponse, http } from 'msw';

import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { expect, userEvent, within } from 'storybook/test';
import { REACT_APP_SERVER_BASE_URL } from '~/config';
import {
  FeatureFlagKey,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { SettingsExperience } from '~/pages/settings/profile/appearance/components/SettingsExperience';
import { mockedClientConfig } from '~/testing/mock-data/config';
import {
  mockCurrentWorkspace,
  mockedUserData,
} from '~/testing/mock-data/users';

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/Settings/SettingsExperience',
  component: SettingsExperience,
  decorators: [PageDecorator],
  args: { routePath: '/settings/experience' },
  parameters: {
    msw: graphqlMocks,
    date: new Date('2021-02-01T00:00:00.000Z'),
  },
};

export default meta;

export type Story = StoryObj<typeof SettingsExperience>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findAllByText('Experience', undefined, {
      timeout: 3000,
    });

    await canvas.findByText('Formats');
    await expect(
      canvas.queryByRole('link', { name: 'Notifications' }),
    ).not.toBeInTheDocument();
  },
};

export const NotificationsTab: Story = {
  beforeEach: () => {
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      featureFlags: [
        { key: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED, value: true },
      ],
    });
    jotaiStore.set(currentUserWorkspaceState.atom, {
      ...mockedUserData.currentUserWorkspace,
      permissionFlags: [PermissionFlagType.AI],
    });
  },
  parameters: {
    msw: {
      handlers: [
        http.get(`${REACT_APP_SERVER_BASE_URL}/client-config`, () =>
          HttpResponse.json({
            ...mockedClientConfig,
            webPushVapidPublicKey: 'story-vapid-public-key',
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole(
        'link',
        { name: 'Notifications' },
        { timeout: 3000 },
      ),
    );

    await canvas.findByText('Notify me about');
    await expect(canvas.queryByText('Formats')).not.toBeInTheDocument();
    await expect(
      canvas.getByRole('switch', { name: 'Push for Mentions' }),
    ).toBeInTheDocument();
  },
};
