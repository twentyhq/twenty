import { InboxDirectMessageAvatar } from '@/inbox/components/InboxDirectMessageAvatar';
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
      <InboxDirectMessageAvatar
        workspaceMemberId={member.workspaceMemberId}
        name={member.name}
        avatarUrl={member.avatarUrl}
        colorSeed={member.workspaceMemberId}
        isInSidebar
      />
    }
    onClick={() => onSelect(member.workspaceMemberId)}
    triggerEvent="CLICK"
    preventCollapseOnMobile
  />
);
