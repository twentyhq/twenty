import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { CampaignMissingSenderBanner } from '@/activities/emails/components/CampaignMissingSenderBanner';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { ComponentWithRouterDecorator } from '~/testing/decorators/ComponentWithRouterDecorator';
import { PermissionFlagsDecorator } from '~/testing/decorators/PermissionFlagsDecorator';

const meta: Meta<typeof CampaignMissingSenderBanner> = {
  title: 'Modules/Activities/Emails/CampaignMissingSenderBanner',
  component: CampaignMissingSenderBanner,
  decorators: [PermissionFlagsDecorator, ComponentWithRouterDecorator],
};

export default meta;
type Story = StoryObj<typeof CampaignMissingSenderBanner>;

export const WithWorkspacePermission: Story = {
  parameters: { permissionFlags: [PermissionFlagType.WORKSPACE] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByRole('button', { name: 'Add email channel' }),
    ).toBeVisible();
  },
};

export const WithoutWorkspacePermission: Story = {
  parameters: { permissionFlags: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByText(
        'Ask a workspace admin to add a sending address.',
      ),
    ).toBeVisible();
    expect(canvas.queryByRole('button')).toBeNull();
  },
};
