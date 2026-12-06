import { type InboxDirectMessageMember } from '@/inbox/types/InboxDirectMessageMember';
import { type InboxDirectMessageSidebarItem } from '@/inbox/types/InboxDirectMessageSidebarItem';

export const INBOX_DIRECT_MESSAGE_PRESENTATION_FIXTURE = {
  currentMember: {
    workspaceMemberId: 'raphael',
    name: 'Raphael',
  },
  directMessages: [
    {
      threadId: 'dm-anna',
      peer: {
        workspaceMemberId: 'anna',
        name: 'Anna',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-felix',
      peer: {
        workspaceMemberId: 'felix',
        name: 'Felix',
      },
      isUnread: true,
    },
    {
      threadId: 'dm-alice',
      peer: {
        workspaceMemberId: 'alice',
        name: 'Alice',
      },
      isUnread: true,
    },
    {
      threadId: 'dm-thomas',
      peer: {
        workspaceMemberId: 'thomas',
        name: 'Thomas',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-mike',
      peer: {
        workspaceMemberId: 'mike',
        name: 'Mike',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-emma',
      peer: {
        workspaceMemberId: 'emma',
        name: 'Emma',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-hugo',
      peer: {
        workspaceMemberId: 'hugo',
        name: 'Hugo',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-ines',
      peer: {
        workspaceMemberId: 'ines',
        name: 'Ines',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-jules',
      peer: {
        workspaceMemberId: 'jules',
        name: 'Jules',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-karim',
      peer: {
        workspaceMemberId: 'karim',
        name: 'Karim',
      },
      isUnread: false,
    },
    {
      threadId: 'dm-lucas',
      peer: {
        workspaceMemberId: 'lucas',
        name: 'Lucas',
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
