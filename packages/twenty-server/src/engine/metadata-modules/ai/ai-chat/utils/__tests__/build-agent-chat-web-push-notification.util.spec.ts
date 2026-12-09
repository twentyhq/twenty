import { setupI18n } from '@lingui/core';
import { AgentChatThreadConversationType } from 'twenty-shared/ai';

import { buildAgentChatWebPushNotification } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-chat-web-push-notification.util';

const i18n = setupI18n({ locale: 'en', messages: { en: {} } });

const ME = 'member-me';
const FELIX = 'member-felix';

const workspaceMemberById = {
  [FELIX]: {
    id: FELIX,
    name: { firstName: 'Felix', lastName: 'Martin' },
    userEmail: 'felix@example.com',
  },
  [ME]: {
    id: ME,
    name: { firstName: 'Grace', lastName: 'Hopper' },
    userEmail: 'grace@example.com',
  },
};

const channelThread = {
  id: 'thread-1',
  title: 'Roadmap',
  conversationType: AgentChatThreadConversationType.STANDARD,
  directMessageFirstWorkspaceMemberId: null,
  directMessageSecondWorkspaceMemberId: null,
  assigneeId: null,
  lastActivityAt: '2026-11-16T10:00:00.000Z',
  lastMessageText: 'Ship it on Friday',
  lastMessageSenderWorkspaceMemberId: FELIX,
  deletedAt: null,
};

const MESSAGE_EVENT = {
  kind: 'MESSAGE' as const,
  lastActivityAt: '2026-11-16T10:00:00.000Z',
  questionMessageId: null,
};

const build = (
  overrides: Partial<Parameters<typeof buildAgentChatWebPushNotification>[0]>,
) =>
  buildAgentChatWebPushNotification({
    i18n,
    thread: channelThread,
    recipientWorkspaceMemberId: ME,
    workspaceMemberById,
    isPreviewEnabled: true,
    assistantDisplayName: 'Scout',
    preferenceKey: 'FOLLOWED',
    event: MESSAGE_EVENT,
    ...overrides,
  });

describe('buildAgentChatWebPushNotification', () => {
  it('should name the sender and the chat', () => {
    expect(build({})).toEqual({
      title: 'Felix Martin in Roadmap',
      body: 'Ship it on Friday',
      url: '/inbox/thread-1',
      tag: 'inbox-thread-1',
    });
  });

  it('should only name the other member of a direct message', () => {
    expect(
      build({
        thread: {
          ...channelThread,
          title: null,
          conversationType: AgentChatThreadConversationType.DIRECT_MESSAGE,
          directMessageFirstWorkspaceMemberId: FELIX,
          directMessageSecondWorkspaceMemberId: ME,
        },
      }).title,
    ).toBe('Felix Martin');
  });

  it('should show the stored plain text as is', () => {
    expect(
      build({
        thread: {
          ...channelThread,
          lastMessageText: 'Ask @Scout *helper* about the 2. draft',
        },
      }).body,
    ).toBe('Ask @Scout *helper* about the 2. draft');
  });

  it('should turn mentions left in an older preview into names', () => {
    expect(
      build({
        thread: {
          ...channelThread,
          lastMessageText:
            'Ask [[record:agentChatAssistant:agentChatAssistant:Ada]] to call [[record:company:20202020-a305-41e7-8c72-ba44072a4c58:Acme]] today',
        },
      }).body,
    ).toBe('Ask @Scout to call Acme today');
  });

  it('should fall back to New message when an older preview is only a cut mention', () => {
    expect(
      build({
        thread: {
          ...channelThread,
          lastMessageText:
            '[[record:company:20202020-a305-41e7-8c72-ba44072a4c58:Acm',
        },
      }).body,
    ).toBe('New message');
  });

  it('should hide the sender, the chat and the message text when the preview is off', () => {
    expect(build({ isPreviewEnabled: false })).toEqual({
      title: 'New message',
      body: '',
      url: '/inbox/thread-1',
      tag: 'inbox-thread-1',
    });
  });

  it('should ask for input with the question as the body', () => {
    expect(build({ preferenceKey: 'ASSIGNED_INPUT' })).toEqual({
      title: 'Needs your input',
      body: 'Ship it on Friday',
      url: '/inbox/thread-1',
      tag: 'inbox-thread-1',
    });
  });

  it('should keep asking for input but hide the question when the preview is off', () => {
    expect(
      build({ preferenceKey: 'ASSIGNED_INPUT', isPreviewEnabled: false }),
    ).toEqual({
      title: 'Needs your input',
      body: '',
      url: '/inbox/thread-1',
      tag: 'inbox-thread-1',
    });
  });

  it('should name the member who assigned the chat', () => {
    expect(
      build({
        preferenceKey: 'ASSIGNED',
        event: {
          kind: 'ASSIGNMENT',
          assigneeWorkspaceMemberId: ME,
          assignerWorkspaceMemberId: FELIX,
          assignedAt: '2026-11-16T10:05:00.000Z',
        },
      }),
    ).toEqual({
      title: 'Felix Martin assigned you',
      body: 'Roadmap',
      url: '/inbox/thread-1',
      tag: 'inbox-thread-1',
    });
  });

  it('should say the chat was assigned without naming anyone when the preview is off', () => {
    expect(
      build({
        preferenceKey: 'ASSIGNED',
        event: {
          kind: 'ASSIGNMENT',
          assigneeWorkspaceMemberId: ME,
          assignerWorkspaceMemberId: FELIX,
          assignedAt: '2026-11-16T10:05:00.000Z',
        },
        isPreviewEnabled: false,
      }),
    ).toEqual({
      title: 'Assigned to you',
      body: '',
      url: '/inbox/thread-1',
      tag: 'inbox-thread-1',
    });
  });

  it('should name the sender and the chat for a message in a chat assigned to me', () => {
    expect(build({ preferenceKey: 'ASSIGNED' }).title).toBe(
      'Felix Martin in Roadmap',
    );
  });

  it('should say I was mentioned without naming the last sender', () => {
    expect(build({ preferenceKey: 'MENTION' }).title).toBe(
      'You have been mentioned',
    );
  });
});
