import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { type LogicFunctionFormValues } from '@/logic-functions/hooks/useLogicFunctionUpdateFormState';
import { SettingsLogicFunctionTriggersTab } from '@/settings/logic-functions/components/tabs/SettingsLogicFunctionTriggersTab';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';

const SERVER_ROUTE_URL =
  'http://localhost:3000/webhooks/server/b31aeef5-24c6-46d2-97bc-88eceb6a24d5/f0963829-6937-4777-aa8b-9e7e78e591f8';

const FORM_VALUES_WITHOUT_TRIGGER: LogicFunctionFormValues = {
  name: 'instagram-webhook-resolver',
  description: '',
  timeoutSeconds: 300,
  sourceHandlerCode: '',
  cronTriggerSettings: null,
  databaseEventTriggerSettings: null,
  httpRouteTriggerSettings: null,
  toolTriggerSettings: null,
  workflowActionTriggerSettings: null,
};

const meta: Meta<typeof SettingsLogicFunctionTriggersTab> = {
  title: 'Modules/Settings/LogicFunctions/SettingsLogicFunctionTriggersTab',
  component: SettingsLogicFunctionTriggersTab,
  decorators: [ToastDecorator, ComponentDecorator],
  args: {
    formValues: FORM_VALUES_WITHOUT_TRIGGER,
    onChange: () => () => {},
    readonly: true,
    applicationName: 'Instagram',
  },
};

export default meta;

type Story = StoryObj<typeof SettingsLogicFunctionTriggersTab>;

export const InstalledAppWithoutTrigger: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Bundled with Instagram')).toBeVisible();
  },
};

export const InstalledAppWithServerRoute: Story = {
  args: { hasServerRouteTrigger: true, serverRouteUrl: SERVER_ROUTE_URL },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Server route')).toBeVisible();
    expect(canvas.getByDisplayValue(SERVER_ROUTE_URL)).toBeVisible();
    expect(canvas.queryByText('Bundled with Instagram')).toBeNull();
  },
};

export const InstalledAppWithServerRouteOfUnknownUrl: Story = {
  args: { hasServerRouteTrigger: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Server route')).toBeVisible();
    expect(canvas.queryByText('Bundled with Instagram')).toBeNull();
  },
};
