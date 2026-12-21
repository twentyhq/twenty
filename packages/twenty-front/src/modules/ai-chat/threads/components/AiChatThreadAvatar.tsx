import { useLingui } from '@lingui/react/macro';
import { Avatar, type AvatarSize } from 'twenty-ui/primitives/data-display';

import { useAiChatThreadDisplayLabel } from '@/ai-chat/threads/hooks/useAiChatThreadDisplayLabel';
import { type AiChatThreadDisplayIdentity } from '@/ai-chat/threads/types/AiChatThreadDisplayIdentity';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';

type AiChatThreadAvatarProps = {
  thread: AiChatThreadDisplayIdentity & Pick<AiChatThreadRecord, 'id'>;
  size?: AvatarSize;
};

export const AiChatThreadAvatar = ({
  thread,
  size = 'lg',
}: AiChatThreadAvatarProps) => {
  const { t } = useLingui();
  const displayLabel = useAiChatThreadDisplayLabel({
    thread,
    fallbackLabel: t`Untitled`,
  });

  return (
    <Avatar
      name={displayLabel}
      colorSeed={thread.id}
      size={size}
      shape="circle"
    />
  );
};
