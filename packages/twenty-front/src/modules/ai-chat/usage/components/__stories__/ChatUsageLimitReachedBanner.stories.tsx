import { type Meta, type StoryObj } from '@storybook/react-vite';

import { ChatUsageLimitReachedBanner } from '@/ai-chat/usage/components/ChatUsageLimitReachedBanner';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { ComponentWithRouterDecorator } from '~/testing/decorators/ComponentWithRouterDecorator';
import { PermissionFlagsDecorator } from '~/testing/decorators/PermissionFlagsDecorator';

const meta: Meta<typeof ChatUsageLimitReachedBanner> = {
  title: 'Modules/AI/ChatUsageLimitReachedBanner',
  component: ChatUsageLimitReachedBanner,
  decorators: [PermissionFlagsDecorator, ComponentWithRouterDecorator],
};

export default meta;
type Story = StoryObj<typeof ChatUsageLimitReachedBanner>;

export const WithWorkspacePermission: Story = {
  parameters: { permissionFlags: [PermissionFlagType.WORKSPACE] },
};

export const WithoutWorkspacePermission: Story = {
  parameters: { permissionFlags: [] },
};
