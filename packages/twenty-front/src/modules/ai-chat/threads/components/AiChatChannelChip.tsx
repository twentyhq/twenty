import { Chip } from 'twenty-ui/primitives/data-display';
import { useTheme } from 'twenty-ui/theme';

import { AiChatChannelIcon } from '@/ai-chat/threads/components/AiChatChannelIcon';
import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';

type AiChatChannelChipProps = {
  channel: Pick<AiChatChannel, 'id' | 'name' | 'icon' | 'color'>;
};

export const AiChatChannelChip = ({ channel }: AiChatChannelChipProps) => {
  const theme = useTheme();

  return (
    <Chip
      variant="soft"
      startElement={
        <AiChatChannelIcon channel={channel} size={theme.icon.size.sm} />
      }
    >
      {channel.name}
    </Chip>
  );
};
