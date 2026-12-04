import { Avatar } from 'twenty-ui/primitives/data-display';

import { ChatAssistantAvatar } from '@/ai-chat/components/ChatAssistantAvatar';
import { type AiChatMessageAuthor } from '@/ai-chat/messages/types/AiChatMessageAuthor';
import { AppChip } from '@/applications/components/AppChip';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

type AiChatMessageAuthorAvatarProps = {
  author: AiChatMessageAuthor;
};

export const ChatMessageAuthorAvatar = ({
  author,
}: AiChatMessageAuthorAvatarProps) => {
  switch (author.type) {
    case 'builtInAssistant':
      return <ChatAssistantAvatar />;
    case 'application':
      return <AppChip applicationId={author.applicationId} chipOnly rounded />;
    case 'agent':
      return (
        <Avatar
          colorSeed={author.agentId}
          name={author.name}
          size="md"
          shape="circle"
        />
      );
    case 'member':
      return (
        <Avatar
          src={getAbsoluteImageUrl(author.sender?.avatarUrl)}
          colorSeed={author.senderWorkspaceMemberId}
          name={author.name}
          size="md"
          shape="circle"
        />
      );
    case 'unknown':
      return (
        <Avatar
          colorSeed={author.messageId}
          name={author.name}
          size="md"
          shape="circle"
        />
      );
  }
};
