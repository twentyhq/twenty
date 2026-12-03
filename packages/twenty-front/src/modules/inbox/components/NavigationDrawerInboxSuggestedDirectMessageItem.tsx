import { Avatar } from 'twenty-ui/primitives/data-display';

import { AiChatMemberPresence } from '@/ai-chat/threads/components/AiChatMemberPresence';
import { type InboxDirectMessageMember } from '@/inbox/types/InboxDirectMessageMember';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';

type NavigationDrawerInboxSuggestedDirectMessageItemProps = {
  member: InboxDirectMessageMember;
  onSelect: (workspaceMemberId: string) => void;
};

export const NavigationDrawerInboxSuggestedDirectMessageItem = ({
  member,
  onSelect,
}: NavigationDrawerInboxSuggestedDirectMessageItemProps) => (
  <NavigationDrawerItem
    label={member.name}
    Icon={
      <AiChatMemberPresence workspaceMemberId={member.workspaceMemberId}>
        <Avatar
          name={member.name}
          src={member.avatarUrl}
          colorSeed={member.workspaceMemberId}
          shape="circle"
          size="md"
        />
      </AiChatMemberPresence>
    }
    onClick={() => onSelect(member.workspaceMemberId)}
    triggerEvent="CLICK"
    preventCollapseOnMobile
  />
);
