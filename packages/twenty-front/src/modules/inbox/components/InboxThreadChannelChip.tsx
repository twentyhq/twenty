import { isDefined } from 'twenty-shared/utils';

import { AiChatChannelChip } from '@/ai-chat/threads/components/AiChatChannelChip';
import { aiChatChannelFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatChannelFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

type InboxThreadChannelChipProps = {
  coreRecordId: string;
};

export const InboxThreadChannelChip = ({
  coreRecordId,
}: InboxThreadChannelChipProps) => {
  const aiChatChannel = useAtomFamilySelectorValue(
    aiChatChannelFamilySelector,
    coreRecordId,
  );

  return isDefined(aiChatChannel) ? (
    <AiChatChannelChip channel={aiChatChannel} />
  ) : null;
};
