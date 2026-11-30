import { getInboxChatAttentions } from '@/inbox/utils/getInboxChatAttentions';

const READ_SUMMARY = {
  unreadOpenThreadCount: 0,
  unreadTriageThreadCount: 0,
  hasUnreadNeedsInputThread: false,
  hasUnreadMentionThread: false,
  hasUnreadAssignedThread: false,
  hasUnreadDirectMessageThread: false,
};

describe('getInboxChatAttentions', () => {
  it('flags nothing once every chat is read', () => {
    expect(getInboxChatAttentions(READ_SUMMARY)).toEqual({
      chatAttention: null,
      triageChatAttention: null,
    });
  });

  it('flags an unread question you can answer as needing you everywhere', () => {
    expect(
      getInboxChatAttentions({
        ...READ_SUMMARY,
        unreadOpenThreadCount: 1,
        unreadTriageThreadCount: 1,
        hasUnreadNeedsInputThread: true,
      }),
    ).toEqual({ chatAttention: 'needs-you', triageChatAttention: 'needs-you' });
  });

  it('flags an unread direct message as needing you outside the triage rows', () => {
    expect(
      getInboxChatAttentions({
        ...READ_SUMMARY,
        unreadOpenThreadCount: 1,
        hasUnreadDirectMessageThread: true,
      }),
    ).toEqual({ chatAttention: 'needs-you', triageChatAttention: null });
  });

  it('flags any other unread chat as unread', () => {
    expect(
      getInboxChatAttentions({
        ...READ_SUMMARY,
        unreadOpenThreadCount: 1,
        unreadTriageThreadCount: 1,
      }),
    ).toEqual({ chatAttention: 'unread', triageChatAttention: 'unread' });
  });
});
