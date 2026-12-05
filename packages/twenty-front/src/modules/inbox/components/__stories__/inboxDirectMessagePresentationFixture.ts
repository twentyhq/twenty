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
    },
    {
      threadId: 'dm-felix',
      peer: {
        workspaceMemberId: 'felix',
        name: 'Felix',
        email: 'felix@example.com',
      },
      isUnread: true,
    },
    {
      threadId: 'dm-alice',
      peer: {
        workspaceMemberId: 'alice',
        name: 'Alice',
        email: 'alice@example.com',
      },
      isUnread: true,
    },
    {
      threadId: 'dm-thomas',
      peer: {
        workspaceMemberId: 'thomas',
        name: 'Thomas',
        email: 'thomas@example.com',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-mike',
      peer: {
        workspaceMemberId: 'mike',
        name: 'Mike',
        email: 'mike@example.com',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-emma',
      peer: {
        workspaceMemberId: 'emma',
        name: 'Emma',
        email: 'emma@example.com',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-hugo',
      peer: {
        workspaceMemberId: 'hugo',
        name: 'Hugo',
        email: 'hugo@example.com',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-ines',
      peer: {
        workspaceMemberId: 'ines',
        name: 'Ines',
        email: 'ines@example.com',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-jules',
      peer: {
        workspaceMemberId: 'jules',
        name: 'Jules',
        email: 'jules@example.com',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-karim',
      peer: {
        workspaceMemberId: 'karim',
        name: 'Karim',
        email: 'karim@example.com',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-lucas',
      peer: {
        workspaceMemberId: 'lucas',
        name: 'Lucas',
        email: 'lucas@example.com',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-former-member',
      peer: null,
      isUnread: false,
    },
  ],
} satisfies {
  currentMember: InboxDirectMessageMember;
  directMessages: InboxDirectMessageSidebarItem[];
};
