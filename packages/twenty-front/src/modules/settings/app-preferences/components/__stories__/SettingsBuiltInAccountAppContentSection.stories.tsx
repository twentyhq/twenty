import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { SettingsBuiltInAccountAppContentSection } from '@/settings/app-preferences/components/SettingsBuiltInAccountAppContentSection';
import { BUILT_IN_ACCOUNT_APPS } from '@/settings/app-preferences/constants/BuiltInAccountApps';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';

const GOOGLE_APP = BUILT_IN_ACCOUNT_APPS[0];

const meta: Meta<typeof SettingsBuiltInAccountAppContentSection> = {
  title:
    'Modules/Settings/AppPreferences/SettingsBuiltInAccountAppContentSection',
  component: SettingsBuiltInAccountAppContentSection,
  decorators: [ComponentDecorator],
  args: {
    builtInAccountApp: GOOGLE_APP,
    applicationName: 'Gmail and Calendar',
  },
};

export default meta;

type Story = StoryObj<typeof SettingsBuiltInAccountAppContentSection>;

export const EmailsAndCalendar: Story = {
  decorators: [ObjectMetadataItemsDecorator],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByText('What Gmail and Calendar adds to your workspace'),
    ).toBeVisible();
    expect(canvas.getByText('Objects')).toBeVisible();
    expect(
      canvas.getByText(
        'Messages, Message Threads, Message Participants, Calendar events, Calendar event participants',
      ),
    ).toBeInTheDocument();
    expect(canvas.getByText('5')).toBeVisible();
    expect(canvas.queryByRole('link')).not.toBeInTheDocument();
  },
};

export const EmailsOnly: Story = {
  decorators: [ObjectMetadataItemsDecorator],
  args: {
    builtInAccountApp: { ...GOOGLE_APP, hasCalendar: false },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByText(
        'Messages, Message Threads, Message Participants',
      ),
    ).toBeInTheDocument();
    expect(canvas.getByText('3')).toBeVisible();
  },
};

export const WithoutObjectMetadata: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(canvas.queryByText('Content')).not.toBeInTheDocument();
  },
};
