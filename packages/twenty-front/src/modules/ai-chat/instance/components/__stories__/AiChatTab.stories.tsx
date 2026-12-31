import { AiChatInstanceDecorator } from '~/testing/decorators/AiChatInstanceDecorator';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { styled } from '@linaria/react';
import { useStore } from 'jotai';
import { graphql, HttpResponse } from 'msw';
import { Suspense, useEffect, useState } from 'react';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { ComponentDecorator } from 'twenty-ui/testing';
import { ThemeProvider } from 'twenty-ui/theme';

import { AiChatTab } from '@/ai-chat/instance/components/AiChatTab';
import { AI_CHAT_NEW_THREAD_RECIPIENT_SUGGESTIONS_PAGE_SIZE } from '@/ai-chat/composer/constants/AiChatNewThreadRecipientSuggestionsPageSize';
import { AI_CHAT_SURFACE } from '@/ai-chat/constants/AiChatSurface';
import { AiChatSurfaceContext } from '@/ai-chat/contexts/AiChatSurfaceContext';
import { aiChatComposerDraftsState } from '@/ai-chat/states/composer/aiChatComposerDraftsState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { aiChatNewThreadRecipientFieldShouldFocusFamilyState } from '@/ai-chat/composer/states/aiChatNewThreadRecipientFieldShouldFocusFamilyState';
import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { aiChatThreadReplyIsSendingFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyIsSendingFamilyState';
import { initializeNewAiChatStory } from '@/inbox/testing/initializeNewAiChatStory';
import { hasRequestedWorkspaceSetupChatState } from '@/onboarding/states/hasRequestedWorkspaceSetupChatState';
import { isWorkspaceSetupChatActiveState } from '@/ai-chat/states/isWorkspaceSetupChatActiveState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { AiChatNewThreadPageContent } from '@/ai-chat/instance/components/AiChatNewThreadPageContent';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ChatObjectMetadataDecorator } from '~/testing/decorators/ChatObjectMetadataDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { RootDecorator } from '~/testing/decorators/RootDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import {
  mockCurrentWorkspace,
  mockedWorkspaceMemberData,
} from '~/testing/mock-data/users';

const StyledPageChat = styled.div`
  display: flex;
  height: 100%;
  width: 100%;
`;

const NewChatStory = () => (
  <StyledPageChat>
    <Suspense fallback={null}>
      <AiChatNewThreadPageContent showInformationBanner={false} />
    </Suspense>
  </StyledPageChat>
);

const WorkspaceSetupChatStory = () => {
  const store = useStore();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    store.set(isWorkspaceSetupChatActiveState.atom, true);
    store.set(hasRequestedWorkspaceSetupChatState.atom, true);
    setIsReady(true);

    return () => {
      store.set(isWorkspaceSetupChatActiveState.atom, false);
      store.set(hasRequestedWorkspaceSetupChatState.atom, false);
    };
  }, [store]);

  return isReady ? (
    <AiChatSurfaceContext.Provider value={AI_CHAT_SURFACE.SIDE_PANEL}>
      <Suspense fallback={null}>
        <AiChatTab />
      </Suspense>
    </AiChatSurfaceContext.Provider>
  ) : null;
};

const meta = {
  title: 'Modules/AI/AiChatTab',
  component: AiChatTab,
  decorators: [
    AiChatInstanceDecorator,
    ComponentDecorator,
    RootDecorator,
    ToastDecorator,
    MemoryRouterDecorator,
  ],
  parameters: { container: { width: 480, height: 700 } },
} satisfies Meta<typeof AiChatTab>;

export default meta;
type Story = StoryObj<typeof meta>;

const newChatParameters = {
  msw: {
    handlers: [
      graphql.query('GetAiChatUsage', () =>
        HttpResponse.json({ data: { aiChatUsage: null } }),
      ),
    ],
  },
};

const GENERAL_CHANNEL: AiChatChannel = {
  __typename: 'AgentChatChannel',
  id: '20202020-7c1e-4a0f-9d2b-3f4e5a6b7c8f',
  name: 'General',
  icon: 'IconMessages',
  color: 'green',
  isAccessible: true,
  applicationId: 'workspace-custom-application-id',
  position: 0,
  roleIds: [],
};

const expectNewChatWelcome = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  const heading = await canvas.findByRole('heading', { name: 'Marcel' });

  await expect(heading).toBeVisible();
  await expect(canvas.getByText('Your AI assistant')).toBeVisible();

  await expect(
    canvas.getByRole('button', { name: 'Create a workflow' }),
  ).toBeVisible();
  await expect(
    canvas.getByRole('button', { name: 'Create a record' }),
  ).toBeVisible();
  await expect(
    canvas.getByRole('button', { name: 'See what I can do' }),
  ).toBeVisible();
  await expect(canvas.getByRole('textbox')).toBeVisible();
  await expect(
    canvas.getByRole('button', { name: 'Send message' }),
  ).toBeDisabled();
};

export const FullPageNewChat: Story = {
  decorators: [ChatObjectMetadataDecorator, ObjectMetadataItemsDecorator],
  beforeEach: () => initializeNewAiChatStory({ isInboxEnabled: false }),
  parameters: {
    ...newChatParameters,
    container: { width: 1000, height: 784 },
  },
  render: () => <NewChatStory />,
  play: async ({ canvasElement }) => expectNewChatWelcome(canvasElement),
};

const focusRecipientRemoval = async ({
  recipients,
  label,
}: {
  recipients: HTMLElement;
  label: string;
}) => {
  const recipientRemoval = within(recipients).getByRole('button', {
    name: `Remove ${label}`,
  });

  recipientRemoval.focus();
  await expect(recipientRemoval).toBeVisible();

  return recipientRemoval;
};

export const InboxNewChat: Story = {
  ...FullPageNewChat,
  beforeEach: () => {
    initializeNewAiChatStory({ isInboxEnabled: true });
    jotaiStore.set(currentWorkspaceMembersState.atom, [
      ...jotaiStore.get(currentWorkspaceMembersState.atom),
      ...Array.from(
        { length: AI_CHAT_NEW_THREAD_RECIPIENT_SUGGESTIONS_PAGE_SIZE + 10 },
        (_, index) => ({
          ...mockedWorkspaceMemberData,
          id: `20202020-7c1e-4a0f-9d2b-${String(index).padStart(12, '0')}`,
          name: { firstName: 'Teammate', lastName: String(index + 1) },
          userEmail: `teammate${index + 1}@example.com`,
        }),
      ),
    ]);
  },
  parameters: {
    ...newChatParameters,
    container: { width: 660, height: 784 },
  },
  play: async ({ canvasElement }) => {
    await expectNewChatWelcome(canvasElement);

    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const recipients = canvas.getByRole('group', { name: 'Recipients' });
    const addRecipients = within(recipients).getByRole('combobox', {
      name: 'Add people or a channel',
    });

    await userEvent.click(
      await focusRecipientRemoval({ recipients, label: 'Marcel' }),
    );
    await expect(
      within(recipients).queryByRole('button', { name: 'Remove Marcel' }),
    ).not.toBeInTheDocument();
    await expect(
      jotaiStore.get(
        aiChatComposerNewThreadRecipientsFamilyState.atomFamily(
          jotaiStore.get(newAiChatThreadIdState.atom),
        ),
      ).isAssistantParticipant,
    ).toBe(false);
    await expect(addRecipients).toHaveFocus();

    await userEvent.click(addRecipients);
    const suggestionList = await body.findByRole('listbox', {
      name: 'Select recipients',
    });

    await expect(within(suggestionList).getAllByRole('option')).toHaveLength(
      AI_CHAT_NEW_THREAD_RECIPIENT_SUGGESTIONS_PAGE_SIZE,
    );
    fireEvent.scroll(suggestionList, {
      target: { scrollTop: suggestionList.scrollHeight },
    });
    await waitFor(() =>
      expect(
        within(suggestionList).getAllByRole('option').length,
      ).toBeGreaterThan(AI_CHAT_NEW_THREAD_RECIPIENT_SUGGESTIONS_PAGE_SIZE),
    );
    await userEvent.type(addRecipients, 'Jane');
    const janeOption = await body.findByRole('option', { name: /Jane Doe/ });

    await expect(
      body.queryByRole('option', { name: 'Marcel' }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(janeOption).toHaveAttribute('data-highlighted'));
    await userEvent.keyboard('{Enter}');
    await expect(within(recipients).getByText('Jane Doe')).toBeVisible();
    await expect(addRecipients).toHaveValue('');
    await expect(addRecipients).toHaveFocus();
    await userEvent.click(addRecipients);
    await userEvent.click(await body.findByRole('option', { name: 'Marcel' }));
    await expect(within(recipients).getByText('Marcel')).toBeVisible();
    await userEvent.type(addRecipients, 'Nobody');
    await waitFor(() =>
      expect(body.getByText('No recipients found')).toBeVisible(),
    );
    await userEvent.clear(addRecipients);
    await waitFor(() =>
      expect(body.getAllByRole('option')).toHaveLength(
        AI_CHAT_NEW_THREAD_RECIPIENT_SUGGESTIONS_PAGE_SIZE,
      ),
    );
    await userEvent.keyboard('{Escape}');
    await expect(addRecipients).toHaveFocus();
    await userEvent.keyboard('{Backspace}');
    await expect(within(recipients).getByText('Jane Doe')).toBeVisible();
    await userEvent.keyboard('{Backspace}');
    await expect(
      within(recipients).queryByText('Jane Doe'),
    ).not.toBeInTheDocument();
    await expect(within(recipients).getByText('Marcel')).toBeVisible();
    await expect(addRecipients).toHaveValue('');
    const isSendingMessageAtom =
      aiChatThreadReplyIsSendingFamilyState.atomFamily({
        threadId: jotaiStore.get(newAiChatThreadIdState.atom),
      });

    jotaiStore.set(isSendingMessageAtom, true);
    await waitFor(() =>
      expect(
        canvas.queryByRole('group', { name: 'Recipients' }),
      ).not.toBeInTheDocument(),
    );

    jotaiStore.set(isSendingMessageAtom, false);
    await focusRecipientRemoval({
      recipients: await canvas.findByRole('group', { name: 'Recipients' }),
      label: 'Marcel',
    });
  },
};

export const InboxNewChatDark: Story = {
  ...InboxNewChat,
  render: () => (
    <ThemeProvider colorScheme="dark" applyToRoot={false}>
      <NewChatStory />
    </ThemeProvider>
  ),
  play: FullPageNewChat.play,
};

export const InboxNewDirectMessage: Story = {
  ...FullPageNewChat,
  beforeEach: () => {
    initializeNewAiChatStory({ isInboxEnabled: true });

    const threadId = jotaiStore.get(newAiChatThreadIdState.atom);

    jotaiStore.set(
      aiChatComposerNewThreadRecipientsFamilyState.atomFamily(threadId),
      {
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: [],
      },
    );
    jotaiStore.set(
      aiChatNewThreadRecipientFieldShouldFocusFamilyState.atomFamily({
        threadId,
      }),
      true,
    );
  },
  parameters: {
    ...newChatParameters,
    container: { width: 660, height: 784 },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const recipients = await canvas.findByRole('group', { name: 'Recipients' });
    const addRecipients = within(recipients).getByRole('combobox', {
      name: 'Add people or a channel',
    });

    await waitFor(() => expect(addRecipients).toHaveFocus());
    await expect(
      await body.findByRole('listbox', { name: 'Select recipients' }),
    ).toBeVisible();
    await expect(
      jotaiStore.get(
        aiChatNewThreadRecipientFieldShouldFocusFamilyState.atomFamily({
          threadId: jotaiStore.get(newAiChatThreadIdState.atom),
        }),
      ),
    ).toBe(false);
  },
};

export const InboxNewChannelChat: Story = {
  ...FullPageNewChat,
  beforeEach: () => {
    initializeNewAiChatStory({ isInboxEnabled: true });
    jotaiStore.set(aiChatChannelsState.atom, [GENERAL_CHANNEL]);
    jotaiStore.set(
      aiChatComposerNewThreadRecipientsFamilyState.atomFamily(
        jotaiStore.get(newAiChatThreadIdState.atom),
      ),
      {
        channelId: GENERAL_CHANNEL.id,
        isAssistantParticipant: true,
        recipientWorkspaceMemberIds: [],
      },
    );
  },
  parameters: {
    ...newChatParameters,
    container: { width: 660, height: 784 },
  },
  play: async ({ canvasElement }) => {
    await expectNewChatWelcome(canvasElement);

    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const recipients = canvas.getByRole('group', { name: 'Recipients' });

    await expect(canvas.getAllByText('General')).toHaveLength(2);
    await expect(
      canvas.getByText('Everyone with access can read and reply'),
    ).toBeVisible();

    await userEvent.click(
      await focusRecipientRemoval({ recipients, label: 'Marcel' }),
    );
    await expect(
      await canvas.findByRole('heading', { name: 'General' }),
    ).toBeVisible();
    await expect(
      canvas.getByText('Everyone with access can read and reply'),
    ).toBeVisible();
    await expect(
      canvas.queryByRole('button', { name: 'Create a workflow' }),
    ).not.toBeInTheDocument();

    await userEvent.type(
      within(recipients).getByRole('combobox', {
        name: 'Add people or a channel',
      }),
      'Jane',
    );
    await userEvent.click(
      await body.findByRole('option', { name: /Jane Doe/ }),
    );
    await expect(
      await canvas.findByRole('heading', { name: 'Jane Doe' }),
    ).toBeVisible();
    await expect(
      canvas.getByText('Everyone with access can read and reply'),
    ).toBeVisible();
  },
};

export const NewChatSuggestedPrompt: Story = {
  ...FullPageNewChat,
  play: async ({ canvasElement }) => {
    await expectNewChatWelcome(canvasElement);

    const canvas = within(canvasElement);
    const editor = canvas.getByRole('textbox');

    await userEvent.click(
      canvas.getByRole('button', { name: 'Create a record' }),
    );
    await waitFor(() => expect(editor).toHaveTextContent('Details:'));
    await waitFor(() => expect(editor).toHaveFocus());
    await userEvent.type(editor, 'A new partner');
    await expect(editor).toHaveTextContent('A new partner');
    await expect(
      canvas.getByRole('button', { name: 'Send message' }),
    ).toBeEnabled();

    await waitFor(() =>
      expect(
        jotaiStore.get(aiChatComposerDraftsState.atom)[
          jotaiStore.get(newAiChatThreadIdState.atom)
        ],
      ).toContain('A new partner'),
    );
  },
};

export const WorkspaceSetup: Story = {
  decorators: [ChatObjectMetadataDecorator, ObjectMetadataItemsDecorator],
  beforeEach: () => {
    jotaiStore.set(currentWorkspaceState.atom, mockCurrentWorkspace);
  },
  render: () => <WorkspaceSetupChatStory />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText('Welcome to your workspace'),
    ).toBeVisible();
    await expect(canvas.getByRole('textbox')).toBeVisible();
  },
};

export const WorkspaceSetupCompletion: Story = {
  decorators: [ChatObjectMetadataDecorator, ObjectMetadataItemsDecorator],
  beforeEach: () => {
    jotaiStore.set(currentWorkspaceState.atom, mockCurrentWorkspace);
  },
  render: () => <WorkspaceSetupChatStory />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText('Welcome to your workspace'),
    ).toBeVisible();
    await expect(canvas.getByRole('textbox')).toBeVisible();

    jotaiStore.set(isWorkspaceSetupChatActiveState.atom, false);

    await waitFor(() =>
      expect(
        canvas.queryByText('Welcome to your workspace'),
      ).not.toBeInTheDocument(),
    );
    await expect(canvas.getByRole('textbox')).toBeVisible();
  },
};

const initializeInboxChatWithTeammate = (
  getMessages: (teammateId: string | undefined) => ExtendedUIMessage[],
) => {
  initializeNewAiChatStory({ isInboxEnabled: true });

  const threadId = jotaiStore.get(newAiChatThreadIdState.atom);
  const teammate = jotaiStore
    .get(currentWorkspaceMembersState.atom)
    .find(({ name }) => name.firstName === 'Jane');

  jotaiStore.set(
    aiChatThreadDisplayedMessagesFamilyState.atomFamily({ threadId }),
    getMessages(teammate?.id),
  );
};

export const ReplyToTeammate: Story = {
  ...FullPageNewChat,
  beforeEach: () => {
    initializeInboxChatWithTeammate((teammateId) => [
      {
        id: '20202020-7c1e-4a0f-9d2b-3f4e5a6b7c91',
        role: 'user',
        parts: [
          {
            type: 'text',
            text: 'On it. Their procurement asked for a security review.',
          },
        ],
        metadata: { senderWorkspaceMemberId: teammateId },
      },
    ]);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const reply = await canvas.findByRole('button', { name: 'Reply' });

    reply.focus();
    await userEvent.click(reply);
    await expect(await canvas.findByText('Replying to')).toBeVisible();
    await waitFor(() => expect(canvas.getByRole('textbox')).toHaveFocus());

    await userEvent.click(canvas.getByRole('button', { name: 'Remove quote' }));
    await expect(canvas.queryByText('Replying to')).not.toBeInTheDocument();
  },
};

export const OpenOriginalFromReply: Story = {
  ...FullPageNewChat,
  beforeEach: () => {
    initializeInboxChatWithTeammate((teammateId) => [
      {
        id: '20202020-7c1e-4a0f-9d2b-3f4e5a6b7c91',
        role: 'user',
        parts: [
          {
            type: 'text',
            text: 'On it. Their procurement asked for a security review.',
          },
        ],
        metadata: { senderWorkspaceMemberId: teammateId },
      },
      {
        id: '20202020-8d2f-4b1a-8e3c-4a5b6c7d8e92',
        role: 'user',
        parts: [
          {
            type: 'text',
            text: '> **Jane Doe:** On it. Their procurement asked for a security review.\n\nThanks, I will loop in our security lead.',
          },
        ],
        metadata: { senderWorkspaceMemberId: teammateId },
      },
    ]);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const quote = await canvas.findByRole('button', {
      name: 'View original message',
    });

    await userEvent.click(quote);
    await expect(
      await canvas.findByText('Thanks, I will loop in our security lead.'),
    ).toBeVisible();
  },
};
