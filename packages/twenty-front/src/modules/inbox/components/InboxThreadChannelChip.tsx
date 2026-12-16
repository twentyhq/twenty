import { isDefined } from 'twenty-shared/utils';
import { Chip } from 'twenty-ui/primitives/data-display';
import { useTheme } from 'twenty-ui/theme';

import { AiChatChannelIcon } from '@/ai-chat/threads/components/AiChatChannelIcon';
import { aiChatChannelFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatChannelFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

type InboxThreadChannelChipProps = {
  coreRecordId: string;
};

export const InboxThreadChannelChip = ({
  coreRecordId,
}: InboxThreadChannelChipProps) => {
  const theme = useTheme();
  const aiChatChannel = useAtomFamilySelectorValue(
    aiChatChannelFamilySelector,
    coreRecordId,
  );

  if (!isDefined(aiChatChannel)) {
    return null;
  }

  return (
    <Chip
      variant="plain"
      startElement={
        <AiChatChannelIcon channel={aiChatChannel} size={theme.icon.size.sm} />
      }
    >
      {aiChatChannel.name}
    </Chip>
  );
};
