import { type AssistantAvatarProps } from 'twenty-ui/components/assistant-avatar';
import { Avatar } from 'twenty-ui/primitives/data-display';

import { AiChatAssistantAvatar } from '@/ai-chat/components/AiChatAssistantAvatar';
import { type AiChatMessageAuthor } from '@/ai-chat/messages/types/AiChatMessageAuthor';
import { AppChip } from '@/applications/components/AppChip';
import { CoreAgentIcon } from '@/object-core/agents/components/CoreAgentIcon';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

type AiChatMessageAuthorAvatarProps = {
  author: AiChatMessageAuthor;
  activity?: AssistantAvatarProps['activity'];
};

export const AiChatMessageAuthorAvatar = ({
  author,
  activity,
}: AiChatMessageAuthorAvatarProps) => {
  switch (author.type) {
    case 'builtInAssistant':
      return <AiChatAssistantAvatar activity={activity} />;
    case 'application':
      return <AppChip applicationId={author.applicationId} chipOnly rounded />;
    case 'agent':
      return (
        <CoreAgentIcon
          agentId={author.agentId}
          avatarShape={author.avatarShape}
          avatarFace={author.avatarFace}
          avatarColor={author.avatarColor}
          activity={activity}
          size={16}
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
