import { isCookieAuthActiveState } from '@/auth/states/isCookieAuthActiveState';
import { SettingsProtectedRouteWrapper } from '@/settings/components/SettingsProtectedRouteWrapper';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { SettingsAI } from '~/pages/settings/ai/SettingsAI';
import { createSettingsAiIntegrationStoryFixture } from '~/pages/settings/ai/components/__stories__/createSettingsAiIntegrationStoryFixture';
import { createSettingsAiProbePlay } from '~/pages/settings/ai/components/__stories__/createSettingsAiProbePlay';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';

const fixture = createSettingsAiIntegrationStoryFixture();

const meta = {
  title: 'Pages/Settings/AI/Probe8',
  component: SettingsAI,
  decorators: [PageDecorator],
  args: {
    routePath: '/settings/ai',
    routeParams: {},
    additionalRoutes: ['/settings/profile'],
  },
  beforeEach: async () => {
    await fixture.reset({
      permissionFlags: [
        PermissionFlagType.AI_SETTINGS,
        PermissionFlagType.AI,
        PermissionFlagType.WORKSPACE,
      ],
      isInboxEnabled: true,
    });
  },
  afterEach: () => {
    jotaiStore.set(isCookieAuthActiveState.atom, false);
  },
  parameters: { mockingDate: null, msw: { handlers: fixture.handlers } },
  render: () => (
    <SettingsProtectedRouteWrapper
      settingsPermission={PermissionFlagType.AI_SETTINGS}
    >
      <SettingsAI />
    </SettingsProtectedRouteWrapper>
  ),
} satisfies Meta<PageDecoratorArgs>;

export default meta;
type Story = StoryObj<PageDecoratorArgs>;

export const Immediate: Story = {
  play: createSettingsAiProbePlay({
    fixture,
    name: 'immediate',
    shouldWaitForUser: false,
  }),
};

export const AfterUserLoad: Story = {
  play: createSettingsAiProbePlay({
    fixture,
    name: 'afterUserLoad',
    shouldWaitForUser: true,
  }),
};
