import { Avatar } from 'twenty-ui/primitives/data-display';

import { AiChatMemberPresence } from '@/ai-chat/threads/components/AiChatMemberPresence';

type InboxDirectMessageAvatarProps = {
  workspaceMemberId: string | undefined;
  name: string;
  avatarUrl: string | null | undefined;
  colorSeed: string;
};

export const InboxDirectMessageAvatar = ({
  workspaceMemberId,
  name,
  avatarUrl,
  colorSeed,
}: InboxDirectMessageAvatarProps) => (
  <AiChatMemberPresence workspaceMemberId={workspaceMemberId}>
    <Avatar
      name={name}
      src={avatarUrl}
      colorSeed={colorSeed}
      shape="circle"
      size="md"
    />
  </AiChatMemberPresence>
);
