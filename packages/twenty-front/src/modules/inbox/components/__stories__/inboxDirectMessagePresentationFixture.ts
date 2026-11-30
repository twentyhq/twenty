import { type InboxDirectMessageMember } from '@/inbox/types/InboxDirectMessageMember';
import { type InboxDirectMessageSidebarItem } from '@/inbox/types/InboxDirectMessageSidebarItem';

export const INBOX_DIRECT_MESSAGE_PRESENTATION_FIXTURE = {
  currentMember: {
    workspaceMemberId: 'raphael',
    name: 'Raphael',
    email: 'raphael@example.com',
  },
  directMessages: [
    {
      threadId: 'dm-anna',
      peer: {
        workspaceMemberId: 'anna',
        name: 'Anna',
        email: 'anna@example.com',
      },
      isUnread: false,
      unreadMessageCount: 0,
    },
    {
      threadId: 'dm-felix',
      peer: {
        workspaceMemberId: 'felix',
        name: 'Felix',
        email: 'felix@example.com',
      },
      isUnread: true,
      unreadMessageCount: 3,
    },
    {
      threadId: 'dm-alice',
      peer: {
        workspaceMemberId: 'alice',
        name: 'Alice',
        email: 'alice@example.com',
      },
      isUnread: true,
      unreadMessageCount: 1,
    },
    {
      threadId: 'dm-thomas',
      peer: {
        workspaceMemberId: 'thomas',
        name: 'Thomas',
        email: 'thomas@example.com',
      },
      isUnread: false,
      unreadMessageCount: 0,
    },
    {
      threadId: 'dm-mike',
      peer: {
        workspaceMemberId: 'mike',
        name: 'Mike',
        email: 'mike@example.com',
      },
      isUnread: false,
      unreadMessageCount: 0,
    },
    {
      threadId: 'dm-lucas',
      peer: {
        workspaceMemberId: 'lucas',
        name: 'Lucas',
        email: 'lucas@example.com',
      },
      isUnread: false,
      unreadMessageCount: 0,
    },
    {
      threadId: 'dm-former-member',
      peer: null,
      isUnread: false,
      unreadMessageCount: 0,
    },
  ],
} satisfies {
  currentMember: InboxDirectMessageMember;
  directMessages: InboxDirectMessageSidebarItem[];
};
