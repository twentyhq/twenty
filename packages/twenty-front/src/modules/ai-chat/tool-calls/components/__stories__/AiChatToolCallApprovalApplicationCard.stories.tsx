import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import {
  type ApplicationProposal,
  type ProposedToolCall,
} from 'twenty-shared/ai';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ComponentDecorator } from 'twenty-ui/testing';

import { AiChatToolCallApprovalCard } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalCard';
import { AiChatInstanceDecorator } from '~/testing/decorators/AiChatInstanceDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { RootDecorator } from '~/testing/decorators/RootDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';

const SLACK_UNIVERSAL_IDENTIFIER = '7a3f1c2e-0b5d-4e8a-9c61-2f4d8b9e1a07';

const SLACK_APPLICATION: ApplicationProposal = {
  action: 'install',
  universalIdentifier: SLACK_UNIVERSAL_IDENTIFIER,
  name: 'Slack',
  description:
    'Post deal updates to your channels and turn Slack threads into CRM notes.',
  author: 'Twenty',
  logoUrl: `${window.location.origin}/images/integrations/slack-logo.png`,
  version: '1.4.0',
  isReviewedByTwenty: true,
  hasMcpServers: false,
  role: {
    recordsPermissions: {
      canReadAllRecords: true,
      canUpdateAllRecords: true,
    },
  },
  objects: [
    {
      universalIdentifier: 'a8e1b0f6-1c2d-4b3a-8e9f-0a1b2c3d4e5f',
      labelPlural: 'Slack Channels',
    },
  ],
  requestedCapabilities: [],
  requestedIframeMediaPermissions: [],
  billsCredits: false,
  billingPrices: [],
  variablesToConfigure: [
    {
      key: 'SLACK_BOT_TOKEN',
      label: 'Bot token',
      isSecret: true,
      isRequired: true,
    },
    {
      key: 'DEFAULT_CHANNEL',
      label: 'Default channel',
      isSecret: false,
      isRequired: false,
    },
  ],
};

type ApplicationProposedToolCall = Extract<
  ProposedToolCall,
  { template: 'application' }
>;

const buildProposal = (
  proposal: Omit<ApplicationProposedToolCall, 'template'>,
): ApplicationProposedToolCall => ({ ...proposal, template: 'application' });

const meta: Meta<typeof AiChatToolCallApprovalCard> = {
  title: 'Modules/AI/AiChatToolCallApprovalApplicationCard',
  component: AiChatToolCallApprovalCard,
  decorators: [
    AiChatInstanceDecorator,
    ObjectMetadataItemsDecorator,
    RootDecorator,
    ToastDecorator,
    MemoryRouterDecorator,
    ComponentDecorator,
  ],
  parameters: { container: { width: 480 } },
};

export default meta;
type Story = StoryObj<typeof AiChatToolCallApprovalCard>;

export const Install: Story = {
  args: {
    toolCallId: 'install-call',
    proposal: buildProposal({
      toolName: 'install_application',
      toolLabel: 'Install Application',
      summary: 'Install Slack so deal updates are posted to #sales',
      arguments: { universalIdentifier: SLACK_UNIVERSAL_IDENTIFIER },
      application: SLACK_APPLICATION,
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Install Slack')).toBeVisible();
    await expect(canvas.getByText('Reviewed by Twenty')).toBeVisible();
    await expect(canvas.getByText('Read and write all records')).toBeVisible();
    await expect(canvas.getByText('Slack Channels')).toBeVisible();
    await expect(
      canvas.getByText('secret, you enter it in Settings'),
    ).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Install' })).toBeEnabled();
    await expect(canvas.getByRole('button', { name: 'Not now' })).toBeEnabled();
  },
};

export const InstallMcpServer: Story = {
  args: {
    toolCallId: 'install-mcp-call',
    proposal: buildProposal({
      toolName: 'install_application',
      toolLabel: 'Install Application',
      summary: 'Connect Linear so I can look up and create issues for you',
      arguments: {
        universalIdentifier: '3c9b8f1e-5a7d-4c2b-8e6f-1d0a9b8c7e6f',
      },
      application: {
        ...SLACK_APPLICATION,
        universalIdentifier: '3c9b8f1e-5a7d-4c2b-8e6f-1d0a9b8c7e6f',
        name: 'Linear',
        description:
          'Gives the AI tools to search, create and update Linear issues.',
        author: 'Linear',
        logoUrl: undefined,
        version: undefined,
        hasMcpServers: true,
        role: undefined,
        objects: [],
        variablesToConfigure: [],
      },
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Install Linear')).toBeVisible();
    await expect(canvas.getByText('MCP')).toBeVisible();
    await expect(canvas.getByText('Tools from Linear')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Install' })).toBeEnabled();
    await expect(canvas.getByRole('button', { name: 'Not now' })).toBeEnabled();
  },
};

export const InstallPaid: Story = {
  args: {
    toolCallId: 'install-paid-call',
    proposal: buildProposal({
      toolName: 'install_application',
      toolLabel: 'Install Application',
      summary: 'Install the call recorder so meetings are transcribed',
      arguments: {
        universalIdentifier: '5d2f7a90-3b1c-4e6d-9f80-7c6b5a493827',
      },
      application: {
        ...SLACK_APPLICATION,
        universalIdentifier: '5d2f7a90-3b1c-4e6d-9f80-7c6b5a493827',
        name: 'Meeting recorder',
        description: 'Records your meetings and links them to your deals.',
        logoUrl: undefined,
        objects: [],
        variablesToConfigure: [],
        billsCredits: true,
        billingPrices: [{ amountCents: 1000, currency: 'USD', per: null }],
        pricingDescription: '$1.00 per recorded hour, billed in credits.',
        requestedIframeMediaPermissions: [
          { origin: 'https://meet.example', microphone: true, camera: false },
        ],
      },
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByText('Bill your workspace $10.00 / month'),
    ).toBeVisible();
    await expect(
      canvas.getByText('Bill credits to your workspace'),
    ).toBeVisible();
    await expect(
      canvas.getByText('Let meet.example use your microphone'),
    ).toBeVisible();
  },
};

export const Uninstall: Story = {
  args: {
    toolCallId: 'uninstall-call',
    proposal: buildProposal({
      toolName: 'uninstall_application',
      toolLabel: 'Uninstall Application',
      summary: 'Remove Slack, which you no longer use',
      arguments: { universalIdentifier: SLACK_UNIVERSAL_IDENTIFIER },
      application: {
        ...SLACK_APPLICATION,
        action: 'uninstall',
        variablesToConfigure: [],
      },
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByText(
        'Removes Slack Channels and all their records. This cannot be undone.',
      ),
    ).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Uninstall' }),
    ).toBeEnabled();
    await expect(canvas.getByRole('button', { name: 'Keep it' })).toBeEnabled();
  },
};

export const UpdateSetting: Story = {
  args: {
    toolCallId: 'update-variable-call',
    proposal: buildProposal({
      toolName: 'update_application_variable',
      toolLabel: 'Update Application Variable',
      summary: 'Post deal updates to #revenue instead of #sales',
      arguments: {
        universalIdentifier: SLACK_UNIVERSAL_IDENTIFIER,
        key: 'DEFAULT_CHANNEL',
        value: '#revenue',
      },
      application: {
        ...SLACK_APPLICATION,
        action: 'updateVariable',
        variable: {
          key: 'DEFAULT_CHANNEL',
          label: 'Default channel',
          currentValue: '#sales',
        },
      },
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('#revenue')).toBeVisible();
    await expect(canvas.getByText('#sales')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeEnabled();
  },
};

export const ApprovePermissions: Story = {
  args: {
    toolCallId: 'approve-permissions-call',
    proposal: buildProposal({
      toolName: 'approve_application_permissions',
      toolLabel: 'Approve Application Permissions',
      summary: 'Approve the permissions Slack 1.4.0 asks for',
      arguments: {
        universalIdentifier: SLACK_UNIVERSAL_IDENTIFIER,
        version: '1.4.0',
      },
      application: {
        ...SLACK_APPLICATION,
        action: 'approvePermissions',
        role: {
          recordsPermissions: {
            objects: [
              {
                objectUniversalIdentifier:
                  STANDARD_OBJECTS.company.universalIdentifier,
                canReadAllRecords: true,
              },
            ],
          },
          canAccessAllTools: true,
        },
      },
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByText('Approve Slack permissions'),
    ).toBeVisible();
    await expect(canvas.getByText('Slack also asks to')).toBeVisible();
    await expect(canvas.getByText('Read 1 object · Companies')).toBeVisible();
    await expect(canvas.getByText('Use all tools')).toBeVisible();
    await expect(canvas.queryByText('Slack Channels')).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Approve' })).toBeEnabled();
    await expect(canvas.getByRole('button', { name: 'Not now' })).toBeEnabled();
  },
};
