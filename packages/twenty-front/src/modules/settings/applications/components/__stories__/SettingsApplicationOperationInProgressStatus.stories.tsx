import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { SettingsApplicationOperationInProgressStatus } from '@/settings/applications/components/SettingsApplicationOperationInProgressStatus';
import { ComponentDecorator } from 'twenty-ui/testing';
import { ApplicationLifecycleOperation } from '~/generated-metadata/graphql';
import { RootDecorator } from '~/testing/decorators/RootDecorator';

const meta: Meta<typeof SettingsApplicationOperationInProgressStatus> = {
  title:
    'Modules/Settings/Applications/SettingsApplicationOperationInProgressStatus',
  component: SettingsApplicationOperationInProgressStatus,
  decorators: [RootDecorator, ComponentDecorator],
};

export default meta;
type Story = StoryObj<typeof SettingsApplicationOperationInProgressStatus>;

export const Installing: Story = {
  args: { operation: ApplicationLifecycleOperation.INSTALL },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Installing')).toBeVisible();
    expect(canvasElement).not.toHaveTextContent('%');
  },
};

export const UpgradingWithProgress: Story = {
  args: { operation: ApplicationLifecycleOperation.UPGRADE, progress: 42 },
  play: async ({ canvasElement }) => {
    expect(
      await within(canvasElement).findByText(/Upgrading/),
    ).toHaveTextContent('Upgrading (42%)');
  },
};

export const UninstallingWithProgress: Story = {
  args: { operation: ApplicationLifecycleOperation.UNINSTALL, progress: 5 },
  play: async ({ canvasElement }) => {
    expect(
      await within(canvasElement).findByText(/Uninstalling/),
    ).toHaveTextContent(/Uninstalling\s+\(5%\)/);
  },
};
