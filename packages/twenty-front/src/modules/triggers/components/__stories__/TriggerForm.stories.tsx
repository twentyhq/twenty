import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { TriggerForm } from '@/triggers/components/TriggerForm';
import { LOGIC_FUNCTION_TRIGGER_TARGET_DEFINITION } from '@/triggers/constants/LogicFunctionTriggerTargetDefinition';
import { AGENT_TRIGGER_TARGET_DEFINITION } from '@/triggers/constants/AgentTriggerTargetDefinition';
import {
  type TriggerCronSettings,
  type TriggerDatabaseEventSettings,
  type TriggerRouteSettings,
} from '@/triggers/types/TriggerSettings';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { WorkspaceDecorator } from '~/testing/decorators/WorkspaceDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const TRIGGER_ID = '6f1b5a3e-3c3f-4f4a-9a43-0a7f5d6c2b11';

const personObjectMetadataItem = getMockObjectMetadataItemOrThrow('person');
const companyObjectMetadataItem = getMockObjectMetadataItemOrThrow('company');

const CRON_SETTINGS: TriggerCronSettings = {
  __typename: 'TriggerCronSettings',
  pattern: '30 9 */2 * *',
  spreadMs: 120_000,
};

const RECORD_SETTINGS: TriggerDatabaseEventSettings = {
  __typename: 'TriggerDatabaseEventSettings',
  objectMetadataId: personObjectMetadataItem.id,
  action: 'updated',
  watchedFieldMetadataIds: personObjectMetadataItem.fields
    .filter(({ name }) => name === 'jobTitle')
    .map(({ id }) => id),
  batchMode: null,
  condition: "jobTitle == 'CEO'",
};

const ROUTE_SETTINGS: TriggerRouteSettings = {
  __typename: 'TriggerRouteSettings',
  path: '/hello',
  httpMethods: ['POST'],
  isAuthRequired: false,
  forwardedRequestHeaders: null,
};

const onSettingsChange = fn();

const meta: Meta<typeof TriggerForm> = {
  title: 'Modules/Triggers/TriggerForm',
  component: TriggerForm,
  parameters: { msw: graphqlMocks },
  args: {
    triggerId: TRIGGER_ID,
    applicationId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    targetDefinition: AGENT_TRIGGER_TARGET_DEFINITION,
    settings: CRON_SETTINGS,
    isReadOnly: false,
    onSettingsChange,
  },
  decorators: [
    ComponentDecorator,
    ObjectMetadataItemsDecorator,
    ToastDecorator,
    MemoryRouterDecorator,
    WorkspaceDecorator,
  ],
  beforeEach: () => {
    onSettingsChange.mockClear();
  },
};

export default meta;

type Story = StoryObj<typeof TriggerForm>;

export const ChangeSchedule: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const hourInput = await canvas.findByDisplayValue('9');

    await userEvent.clear(hourInput);
    await userEvent.type(hourInput, '7');

    await waitFor(() =>
      expect(onSettingsChange).toHaveBeenLastCalledWith({
        ...CRON_SETTINGS,
        pattern: '30 7 */2 * *',
      }),
    );
  },
};

export const ChangeRecordType: Story = {
  args: { settings: RECORD_SETTINGS },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Fields (Optional)')).toBeVisible();
    expect(await canvas.findByText('Condition (Optional)')).toBeVisible();

    await userEvent.click(
      await canvas.findByRole('button', { name: 'People' }),
    );
    await userEvent.type(
      await screen.findByRole('searchbox', { name: 'Search' }),
      'Companies',
    );
    await userEvent.keyboard('{Enter}');

    await waitFor(() =>
      expect(onSettingsChange).toHaveBeenCalledWith({
        ...RECORD_SETTINGS,
        objectMetadataId: companyObjectMetadataItem.id,
        watchedFieldMetadataIds: null,
        condition: null,
      }),
    );
  },
};

export const AppEvent: Story = {
  args: {
    settings: {
      __typename: 'TriggerAppEventSettings',
      eventUniversalIdentifier: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      connectedAccountId: null,
      condition: null,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Event')).toBeVisible();
    expect(canvas.queryByText('Conditions')).not.toBeInTheDocument();
  },
};

export const EveryObjectForFunctions: Story = {
  args: {
    settings: RECORD_SETTINGS,
    targetDefinition: LOGIC_FUNCTION_TRIGGER_TARGET_DEFINITION,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'People' }),
    );
    await userEvent.click(await screen.findByText('All objects'));

    await waitFor(() =>
      expect(onSettingsChange).toHaveBeenCalledWith({
        ...RECORD_SETTINGS,
        objectMetadataId: null,
        watchedFieldMetadataIds: null,
        condition: null,
      }),
    );
  },
};

export const EveryObjectUnavailableForAgents: Story = {
  args: { settings: RECORD_SETTINGS },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'People' }),
    );
    await userEvent.type(
      await screen.findByRole('searchbox', { name: 'Search' }),
      'All objects',
    );

    expect(
      await screen.findByText('Agents need one, each run is paid'),
    ).toBeVisible();

    await userEvent.keyboard('{Enter}');

    expect(onSettingsChange).not.toHaveBeenCalled();
  },
};

export const Route: Story = {
  args: {
    targetDefinition: LOGIC_FUNCTION_TRIGGER_TARGET_DEFINITION,
    settings: ROUTE_SETTINGS,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Live URL')).toBeVisible();
    expect(await canvas.findByText('Sample input')).toBeVisible();

    await userEvent.click(
      await canvas.findByRole('switch', { name: 'Require authentication' }),
    );

    expect(onSettingsChange).toHaveBeenLastCalledWith({
      ...ROUTE_SETTINGS,
      isAuthRequired: true,
    });
  },
};
