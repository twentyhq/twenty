import { type Meta, type StoryObj } from '@storybook/react-vite';

import { AiUsageLimitReachedBanner } from '@/ai-chat/usage/components/AiUsageLimitReachedBanner';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { ComponentWithRouterDecorator } from '~/testing/decorators/ComponentWithRouterDecorator';
import { PermissionFlagsDecorator } from '~/testing/decorators/PermissionFlagsDecorator';

const meta: Meta<typeof AiUsageLimitReachedBanner> = {
  title: 'Modules/AI/AiUsageLimitReachedBanner',
  component: AiUsageLimitReachedBanner,
  decorators: [PermissionFlagsDecorator, ComponentWithRouterDecorator],
};

export default meta;
type Story = StoryObj<typeof AiUsageLimitReachedBanner>;

export const WithWorkspacePermission: Story = {
  parameters: { permissionFlags: [PermissionFlagType.WORKSPACE] },
};

export const WithoutWorkspacePermission: Story = {
  parameters: { permissionFlags: [] },
};
