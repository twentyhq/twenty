import { setupI18n } from '@lingui/core';
import { AgentChatThreadConversationType } from 'twenty-shared/ai';

import { buildAgentChatAssignmentWebPushNotification } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-chat-assignment-web-push-notification.util';

const i18n = setupI18n({ locale: 'en', messages: { en: {} } });

const ME = 'member-me';
const FELIX = 'member-felix';

const workspaceMemberById = {
  [FELIX]: {
    id: FELIX,
    name: { firstName: 'Felix', lastName: 'Martin' },
    userEmail: 'felix@example.com',
  },
};

const thread = {
  id: 'thread-1',
  title: 'Roadmap',
  conversationType: AgentChatThreadConversationType.STANDARD,
  directMessageFirstWorkspaceMemberId: null,
  directMessageSecondWorkspaceMemberId: null,
};

const build = (
  overrides: Partial<
    Parameters<typeof buildAgentChatAssignmentWebPushNotification>[0]
  >,
) =>
  buildAgentChatAssignmentWebPushNotification({
    i18n,
    thread,
    recipientWorkspaceMemberId: ME,
    assignerWorkspaceMemberId: FELIX,
    workspaceMemberById,
    isPreviewEnabled: true,
    ...overrides,
  });

describe('buildAgentChatAssignmentWebPushNotification', () => {
  it('should name who assigned the chat', () => {
    expect(build({})).toEqual({
      title: 'Felix Martin assigned you',
      body: 'Roadmap',
      url: '/inbox/thread-1',
      tag: 'inbox-thread-1',
    });
  });

  it('should fall back to a generic title when the assigner is unknown', () => {
    expect(build({ assignerWorkspaceMemberId: null }).title).toBe(
      'Assigned to you',
    );
  });

  it('should hide the chat when previews are off', () => {
    expect(build({ isPreviewEnabled: false })).toMatchObject({
      title: 'Assigned to you',
      body: '',
    });
  });
});
