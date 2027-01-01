import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { getIconTileColorShades } from 'twenty-ui/components/data-display';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { AiChatDraftIntroLayout } from '@/ai-chat/composer/components/AiChatDraftIntroLayout';
import { AI_CHAT_CHANNEL_ACCESS_DESCRIPTION } from '@/ai-chat/composer/constants/AiChatChannelAccessDescription';
import { AiChatChannelIcon } from '@/ai-chat/threads/components/AiChatChannelIcon';
import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { getAiChatChannelColor } from '@/ai-chat/threads/utils/getAiChatChannelColor';

const StyledChannelTile = styled.div<{ backgroundColor: string }>`
  align-items: center;
  background-color: ${({ backgroundColor }) => backgroundColor};
  border-radius: ${themeCssVariables.border.radius.md};
  display: flex;
  height: ${themeCssVariables.spacing[10]};
  justify-content: center;
  width: ${themeCssVariables.spacing[10]};
`;

type AiChatDraftChannelIntroProps = {
  channel: AiChatChannel;
};

export const AiChatDraftChannelIntro = ({
  channel,
}: AiChatDraftChannelIntroProps) => {
  const { i18n } = useLingui();
  const theme = useTheme();
  const { backgroundColor } = getIconTileColorShades(
    getAiChatChannelColor(channel),
  );

  return (
    <AiChatDraftIntroLayout
      visual={
        <StyledChannelTile backgroundColor={backgroundColor}>
          <AiChatChannelIcon channel={channel} size={theme.icon.size.lg} />
        </StyledChannelTile>
      }
      title={channel.name}
      status={i18n._(AI_CHAT_CHANNEL_ACCESS_DESCRIPTION)}
    />
  );
};
