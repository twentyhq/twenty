import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { EmailThreadPreview } from '@/activities/emails/components/EmailThreadPreview';
import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { ComponentDecorator } from 'twenty-ui/testing';
import {
  MessageChannelType,
  MessageChannelVisibility,
  type TimelineThread,
} from '~/generated/graphql';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const LINKEDIN_APPLICATION = {
  id: '0d6e3f2a-4b1c-4e8a-9f3d-2c5b7a1e6d40',
  name: 'LinkedIn',
  universalIdentifier: '6f1a2b3c-4d5e-4f60-8a7b-9c0d1e2f3a4b',
  logoUrl: null,
  createdAt: '2026-09-01T00:00:00.000Z',
  runHealthCheckOnUserPreferences: false,
};

const thread: TimelineThread = {
  id: '1b2032b1-49da-4b23-8676-916cb19b93fa',
  read: true,
  visibility: MessageChannelVisibility.SHARE_EVERYTHING,
  firstParticipant: {
    personId: '16b5acc6-4f11-43bf-90d4-7e5501f1c2a4',
    workspaceMemberId: null,
    firstName: 'Charles',
    lastName: 'Bochet',
    displayName: 'Charles Bochet',
    avatarUrl: '',
    handle: 'charles@twenty.com',
  },
  lastTwoParticipants: [],
  lastMessageReceivedAt: '2026-10-08T18:00:44.000Z',
  lastMessageBody: 'Happy to walk you through the setup',
  lastMessageIsDraft: false,
  subject: 'A quick hello from Twenty',
  numberOfMessagesInThread: 1,
  participantCount: 1,
  channel: {
    type: MessageChannelType.EMAIL,
    provider: 'google',
    applicationId: null,
    conversationStyle: 'email',
  },
};

const linkedInThread: TimelineThread = {
  ...thread,
  subject: 'Intro from Dreamforce',
  lastMessageBody: 'Great meeting you at Dreamforce. Happy to connect.',
  numberOfMessagesInThread: 4,
  channel: {
    type: MessageChannelType.APP,
    provider: 'app',
    applicationId: LINKEDIN_APPLICATION.id,
    conversationStyle: 'chat',
  },
};

const installLinkedInApplication = () => {
  jotaiStore.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    installedApplications: [
      ...mockCurrentWorkspace.installedApplications,
      LINKEDIN_APPLICATION,
    ],
  });
};

const meta: Meta<typeof EmailThreadPreview> = {
  title: 'Modules/Activities/Emails/EmailThreadPreview',
  component: EmailThreadPreview,
  decorators: [
    ToastDecorator,
    MemoryRouterDecorator,
    ComponentDecorator,
    ObjectMetadataItemsDecorator,
  ],
  args: { thread },
};

export default meta;
type Story = StoryObj<typeof EmailThreadPreview>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('A quick hello from Twenty');
    await expect(canvas.queryByText('Draft')).not.toBeInTheDocument();
  },
};

export const Unread: Story = {
  args: { thread: { ...thread, read: false } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('A quick hello from Twenty');
  },
};

const markMessageThreadAsRead = fn();

export const UnreadWhenMarkingAsReadFails: Story = {
  args: { thread: { ...thread, read: false } },
  beforeEach: () => {
    markMessageThreadAsRead.mockClear();
  },
  parameters: {
    msw: {
      handlers: [
        graphql.mutation('MarkMessageThreadAsRead', ({ variables }) => {
          markMessageThreadAsRead(variables);

          return HttpResponse.json({
            errors: [{ message: 'Could not mark the thread as read' }],
          });
        }),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const subject = await canvas.findByText('A quick hello from Twenty');

    await userEvent.click(subject);
    await waitFor(() =>
      expect(markMessageThreadAsRead).toHaveBeenCalledTimes(1),
    );

    await userEvent.click(subject);
    await waitFor(() =>
      expect(markMessageThreadAsRead).toHaveBeenCalledTimes(2),
    );
  },
};

export const UnreadWhileImpersonating: Story = {
  args: { thread: { ...thread, read: false } },
  beforeEach: () => {
    markMessageThreadAsRead.mockClear();
    jotaiStore.set(currentUserWorkspaceState.atom, {
      permissionFlags: [],
      twoFactorAuthenticationMethodSummary: [],
      isImpersonating: true,
      objectRecordsPermissions: [],
    });

    return () => {
      jotaiStore.set(currentUserWorkspaceState.atom, null);
    };
  },
  parameters: {
    msw: {
      handlers: [
        graphql.mutation('MarkMessageThreadAsRead', ({ variables }) => {
          markMessageThreadAsRead(variables);

          return HttpResponse.json({
            data: { markMessageThreadAsRead: true },
          });
        }),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByText('A quick hello from Twenty'));
    await expect(markMessageThreadAsRead).not.toHaveBeenCalled();
  },
};

export const Draft: Story = {
  args: { thread: { ...thread, lastMessageIsDraft: true } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Draft')).toBeVisible();
  },
};

export const DraftWithSubjectVisibility: Story = {
  args: {
    thread: {
      ...thread,
      lastMessageIsDraft: true,
      visibility: MessageChannelVisibility.SUBJECT,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Draft')).toBeVisible();
    await expect(canvas.getByText('Not shared')).toBeVisible();
    await expect(
      canvas.queryByText('Happy to walk you through the setup'),
    ).not.toBeInTheDocument();
  },
};

export const DraftWithMetadataVisibility: Story = {
  args: {
    thread: {
      ...thread,
      lastMessageIsDraft: true,
      visibility: MessageChannelVisibility.METADATA,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Draft')).toBeVisible();
    await expect(canvas.getByText('Not shared')).toBeVisible();
    await expect(
      canvas.queryByText('A quick hello from Twenty'),
    ).not.toBeInTheDocument();
  },
};

export const LinkedInConversation: Story = {
  args: { thread: linkedInThread },
  beforeEach: installLinkedInApplication,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText(
      'Great meeting you at Dreamforce. Happy to connect.',
    );
    await expect(canvas.queryByText('4')).not.toBeInTheDocument();
    await expect(canvas.getByText('Intro from Dreamforce')).toBeVisible();
    await expect(canvas.getByRole('img', { name: 'LinkedIn' })).toBeVisible();
  },
};

export const LinkedInConversationWithMetadataVisibility: Story = {
  args: {
    thread: {
      ...linkedInThread,
      visibility: MessageChannelVisibility.METADATA,
    },
  },
  beforeEach: installLinkedInApplication,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByRole('img', { name: 'LinkedIn' });
    await expect(
      canvas.queryByText('Intro from Dreamforce'),
    ).not.toBeInTheDocument();
  },
};
