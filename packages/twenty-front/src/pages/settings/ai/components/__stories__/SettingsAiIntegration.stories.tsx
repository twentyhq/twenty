import { isCookieAuthActiveState } from '@/auth/states/isCookieAuthActiveState';
import { SettingsProtectedRouteWrapper } from '@/settings/components/SettingsProtectedRouteWrapper';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { Route, Routes } from 'react-router-dom';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { DEFAULT_AI_CHAT_ASSISTANT_PROFILE } from 'twenty-shared/ai';
import {
  AiChatAssistantMode,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { SettingsAI } from '~/pages/settings/ai/SettingsAI';
import { createSettingsAiIntegrationStoryFixture } from '~/pages/settings/ai/components/__stories__/createSettingsAiIntegrationStoryFixture';
import { SETTINGS_AI_ASSISTANT_PRESETS } from '~/pages/settings/ai/constants/SettingsAiAssistantPresets';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';

const fixture = createSettingsAiIntegrationStoryFixture();

type SettingsAiIntegrationStoryArgs = PageDecoratorArgs & {
  permissionFlags: PermissionFlagType[];
  isInboxEnabled: boolean;
};

const meta = {
  title: 'Pages/Settings/AI/Integration',
  component: SettingsAI,
  decorators: [PageDecorator],
  args: {
    routePath: '/settings/ai',
    routeParams: {},
    additionalRoutes: ['/settings/profile'],
    permissionFlags: [
      PermissionFlagType.AI_SETTINGS,
      PermissionFlagType.AI,
      PermissionFlagType.WORKSPACE,
    ],
    isInboxEnabled: true,
  },
  beforeEach: async ({ args }) => {
    await fixture.reset({
      permissionFlags: args.permissionFlags,
      isInboxEnabled: args.isInboxEnabled,
    });
  },
  afterEach: () => {
    jotaiStore.set(isCookieAuthActiveState.atom, false);
  },
  parameters: { mockingDate: null, msw: { handlers: fixture.handlers } },
  render: () => (
    <Routes>
      <Route
        element={
          <SettingsProtectedRouteWrapper
            settingsPermission={PermissionFlagType.AI_SETTINGS}
          />
        }
      >
        <Route path="*" element={<SettingsAI />} />
      </Route>
    </Routes>
  ),
} satisfies Meta<SettingsAiIntegrationStoryArgs>;

export default meta;
type Story = StoryObj<SettingsAiIntegrationStoryArgs>;

export const OverviewNavigationAndInstructionsPersistence: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const overview = await canvas.findByRole('link', {
      name: 'Overview',
    });

    await waitFor(() =>
      expect(overview).toHaveAttribute('aria-current', 'page'),
    );
    expect(
      canvas.getByRole('heading', { name: 'Workspace MCP server' }),
    ).toBeVisible();
    expect(canvas.getByRole('heading', { name: 'Behavior' })).toBeVisible();
    expect(
      await canvas.findByRole('heading', { name: 'Avatar' }),
    ).toBeVisible();

    const instructions = await canvas.findByRole('textbox', {
      name: 'Workspace Instructions',
    });
    expect(instructions).toHaveAttribute('contenteditable', 'true');
    await userEvent.type(instructions, 'Use concise replies.');
    const caretOffset =
      canvasElement.ownerDocument.getSelection()?.anchorOffset;
    expect(caretOffset).toBeGreaterThan(0);
    expect(fixture.saveInstructions).not.toHaveBeenCalled();

    await waitFor(
      () => expect(fixture.saveInstructions).toHaveBeenCalledOnce(),
      { timeout: 3000 },
    );
    expect(fixture.saveInstructions).toHaveBeenCalledWith({
      aiAdditionalInstructions: expect.stringContaining('Use concise replies.'),
    });
    await fixture.reloadWorkspace();
    expect(instructions).toHaveFocus();
    expect(canvasElement.ownerDocument.getSelection()?.anchorOffset).toBe(
      caretOffset,
    );

    await userEvent.click(canvas.getByRole('link', { name: 'Models' }));
    await canvas.findByRole('heading', { name: 'Models' });
    expect(
      canvas.queryByRole('heading', {
        name: 'Workspace Instructions',
      }),
    ).not.toBeInTheDocument();
    expect(
      canvas.queryByRole('heading', { name: 'System Prompt' }),
    ).not.toBeInTheDocument();

    await userEvent.click(canvas.getByRole('link', { name: 'Overview' }));
    expect(
      await canvas.findByRole('textbox', { name: 'Workspace Instructions' }),
    ).toHaveTextContent('Use concise replies.');
    expect(fixture.saveInstructions).toHaveBeenCalledOnce();

    await userEvent.click(canvas.getByRole('link', { name: 'Set up MCP' }));
    await waitFor(() =>
      expect(canvas.getByRole('link', { name: 'MCP' })).toHaveAttribute(
        'aria-current',
        'page',
      ),
    );
    expect(
      canvas.queryByRole('heading', {
        name: 'Workspace Instructions',
      }),
    ).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('link', { name: 'Overview' }));
    expect(
      await canvas.findByRole('textbox', { name: 'Workspace Instructions' }),
    ).toHaveTextContent('Use concise replies.');
  },
};

export const BehaviorPersistenceAndRetry: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bodyQueries = within(canvasElement.ownerDocument.body);
    const directMessages = await canvas.findByRole('combobox', { name: 'DMs' });
    const inbox = canvas.getByRole('combobox', { name: 'Global inbox' });

    fixture.failNextBehaviorSave();
    await userEvent.click(directMessages);
    await userEvent.click(
      await bodyQueries.findByRole('option', { name: 'Never' }),
    );
    expect(await canvas.findByRole('alert')).toHaveTextContent(
      'You do not have permission to change this behavior.',
    );
    expect(directMessages).toHaveTextContent('Only when mentioned');
    expect(inbox).toHaveTextContent('Auto');

    fixture.pauseSave();
    await userEvent.click(directMessages);
    await userEvent.click(
      await bodyQueries.findByRole('option', { name: 'Never' }),
    );
    await waitFor(() => expect(fixture.saveBehavior).toHaveBeenCalledTimes(2));
    expect(fixture.saveBehavior).toHaveBeenLastCalledWith({
      aiChatDirectMessageAssistantMode: AiChatAssistantMode.NEVER,
    });
    expect(directMessages).toHaveAttribute('data-disabled');
    expect(inbox).toHaveAttribute('data-disabled');
    expect(directMessages).toHaveTextContent('Only when mentioned');

    fixture.resumeSave();
    await waitFor(() => expect(directMessages).toHaveTextContent('Never'));
    expect(canvas.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.click(inbox);
    await userEvent.click(
      await bodyQueries.findByRole('option', { name: 'Only when mentioned' }),
    );
    await waitFor(() => expect(inbox).toHaveTextContent('Only when mentioned'));
    expect(fixture.saveBehavior).toHaveBeenLastCalledWith({
      aiChatInboxAssistantMode: AiChatAssistantMode.MENTION_ONLY,
    });

    await userEvent.click(canvas.getByRole('link', { name: 'Models' }));
    await fixture.reloadWorkspace();
    await userEvent.click(canvas.getByRole('link', { name: 'Overview' }));
    expect(
      await canvas.findByRole('combobox', { name: 'DMs' }),
    ).toHaveTextContent('Never');
    expect(
      canvas.getByRole('combobox', { name: 'Global inbox' }),
    ).toHaveTextContent('Only when mentioned');
  },
};

export const AssistantProfileSaveAndRetry: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const waitForAvatarSave = () =>
      waitFor(() =>
        expect(
          canvas.getByRole('radiogroup', { name: 'Assistant avatar' }),
        ).toHaveAttribute('aria-busy', 'false'),
      );
    const hugo = await canvas.findByRole('radio', { name: 'Hugo' });

    fixture.failNextAssistantSave();
    await userEvent.click(hugo);
    expect(
      await canvas.findByRole('alert', {}, { timeout: 5000 }),
    ).toHaveTextContent('Failed to save assistant settings. Try again.');
    expect(canvas.getByRole('radio', { name: 'Marcel' })).toBeChecked();

    fixture.pauseSave();
    await userEvent.click(hugo);
    await userEvent.click(canvas.getByRole('link', { name: 'Models' }));
    await canvas.findByRole('heading', { name: 'Models' });
    await userEvent.click(canvas.getByRole('link', { name: 'Overview' }));
    const customize = await canvas.findByRole('button', { name: 'Customize' });

    expect(customize).toBeEnabled();
    fixture.resumeSave();
    await waitFor(() =>
      expect(canvas.getByRole('radio', { name: 'Hugo' })).toBeChecked(),
    );
    expect(canvas.queryByRole('alert')).not.toBeInTheDocument();
    expect(fixture.saveAssistantProfile).toHaveBeenLastCalledWith({
      aiChatAssistantProfile: {
        ...SETTINGS_AI_ASSISTANT_PRESETS[1],
        isAvatarAnimated: true,
      },
    });

    await waitForAvatarSave();
    await userEvent.click(customize);
    await userEvent.clear(
      await body.findByRole('textbox', { name: 'Assistant name' }),
    );
    await userEvent.keyboard('Nimbus{Enter}');
    await waitFor(() =>
      expect(customize).toHaveAttribute('aria-pressed', 'true'),
    );
    await waitForAvatarSave();
    expect(fixture.saveAssistantProfile).toHaveBeenLastCalledWith({
      aiChatAssistantProfile: { displayName: 'Nimbus' },
    });
    expect(canvas.getByText(/^Choose when Nimbus participates/)).toBeVisible();
    expect(canvas.getByText(/^Never keeps Nimbus out/)).toBeVisible();

    await userEvent.click(
      body.getByRole('button', { name: 'Reset to Marcel' }),
    );
    await waitFor(() =>
      expect(canvas.getByRole('radio', { name: 'Marcel' })).toBeChecked(),
    );
    expect(fixture.saveAssistantProfile).toHaveBeenLastCalledWith({
      aiChatAssistantProfile: DEFAULT_AI_CHAT_ASSISTANT_PROFILE,
    });
  },
};

export const LegacyTabsWithoutInbox: Story = {
  args: { isInboxEnabled: false, routeHash: '#overview' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const mcp = await canvas.findByRole('link', { name: 'MCP' });

    await waitFor(() => expect(mcp).toHaveAttribute('aria-current', 'page'));
    expect(
      canvas.queryByRole('link', { name: 'Overview' }),
    ).not.toBeInTheDocument();
    expect(
      canvas.queryByRole('heading', { name: 'Behavior' }),
    ).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('link', { name: 'Models' }));
    expect(
      await canvas.findByRole('textbox', { name: 'Workspace Instructions' }),
    ).toHaveAttribute('contenteditable', 'true');
    expect(
      canvas.getByRole('heading', { name: 'System Prompt' }),
    ).toBeVisible();
    expect(fixture.saveBehavior).not.toHaveBeenCalled();
  },
};

export const SettingsPermissionDenied: Story = {
  args: {
    permissionFlags: [PermissionFlagType.AI, PermissionFlagType.WORKSPACE],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByText('Navigated to /settings/profile'),
    ).toBeVisible();
    expect(
      canvas.queryByRole('textbox', { name: 'Workspace Instructions' }),
    ).not.toBeInTheDocument();
    expect(fixture.loadSystemPrompts).not.toHaveBeenCalled();
    expect(fixture.saveInstructions).not.toHaveBeenCalled();
    expect(fixture.saveBehavior).not.toHaveBeenCalled();
  },
};

export const ReadOnlyInstructionsWithoutAiAccess: Story = {
  args: { permissionFlags: [PermissionFlagType.AI_SETTINGS] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const instructions = await canvas.findByRole('textbox', {
      name: 'Workspace Instructions',
    });

    expect(instructions).toHaveAttribute('contenteditable', 'false');
    expect(canvas.getByRole('link', { name: 'Set up MCP' })).toBeVisible();
    expect(
      canvas.queryByRole('link', { name: 'Read system prompts' }),
    ).not.toBeInTheDocument();
    expect(
      canvas.queryByRole('button', { name: 'Expand to full screen' }),
    ).not.toBeInTheDocument();
    expect(fixture.loadSystemPrompts).not.toHaveBeenCalled();
    expect(fixture.saveInstructions).not.toHaveBeenCalled();
  },
};
