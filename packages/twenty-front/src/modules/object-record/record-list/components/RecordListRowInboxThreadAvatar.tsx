import { AiChatThreadAvatar } from '@/ai-chat/threads/components/AiChatThreadAvatar';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { isDefined } from 'twenty-shared/utils';

type RecordListRowInboxThreadAvatarProps = {
  recordId: string;
};

// TODO(@bosiraphael): temporary override, remove once we settle on an architecture to display avatars as record identifiers for inbox threads
export const RecordListRowInboxThreadAvatar = ({
  recordId,
}: RecordListRowInboxThreadAvatarProps) => {
  const aiChatThreadRecord = useAtomFamilySelectorValue(
    aiChatThreadRecordFamilySelector,
    recordId,
  );

  if (!isDefined(aiChatThreadRecord)) {
    return null;
  }

  return <AiChatThreadAvatar thread={aiChatThreadRecord} size="sm" />;
};
