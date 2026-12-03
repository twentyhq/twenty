import { Avatar } from 'twenty-ui/primitives/data-display';

import { AiChatMemberPresence } from '@/ai-chat/threads/components/AiChatMemberPresence';

type InboxDirectMessageAvatarProps = {
  workspaceMemberId: string | undefined;
  name: string;
  avatarUrl: string | null | undefined;
  colorSeed: string;
  isInSidebar?: boolean;
};

export const InboxDirectMessageAvatar = ({
  workspaceMemberId,
  name,
  avatarUrl,
  colorSeed,
  isInSidebar = false,
}: InboxDirectMessageAvatarProps) => (
  <AiChatMemberPresence
    workspaceMemberId={workspaceMemberId}
    surface={isInSidebar ? 'sidebar' : 'page'}
  >
    <Avatar
      name={name}
      src={avatarUrl}
      colorSeed={colorSeed}
      shape="circle"
      size="md"
    />
  </AiChatMemberPresence>
);
