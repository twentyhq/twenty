import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { AI_CHAT_CHANNEL_ACCESS_DESCRIPTION } from '@/ai-chat/composer/constants/AiChatChannelAccessDescription';
import { AiChatChannelChip } from '@/ai-chat/threads/components/AiChatChannelChip';
import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';

const StyledChannelLine = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  justify-content: center;
  max-width: 100%;
`;

type AiChatDraftIntroChannelLineProps = {
  channel: AiChatChannel;
};

export const AiChatDraftIntroChannelLine = ({
  channel,
}: AiChatDraftIntroChannelLineProps) => {
  const { i18n } = useLingui();

  return (
    <StyledChannelLine>
      <AiChatChannelChip channel={channel} />
      <Text color="tertiary">{i18n._(AI_CHAT_CHANNEL_ACCESS_DESCRIPTION)}</Text>
    </StyledChannelLine>
  );
};
