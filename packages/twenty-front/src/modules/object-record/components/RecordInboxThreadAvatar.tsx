import { AiChatThreadAvatar } from '@/ai-chat/threads/components/AiChatThreadAvatar';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

type RecordInboxThreadAvatarProps = {
  recordId: string;
  fallback?: ReactNode;
};

// TODO(@bosiraphael): temporary override, remove once we settle on an architecture to display avatars as record identifiers for inbox threads
export const RecordInboxThreadAvatar = ({
  recordId,
  fallback = null,
}: RecordInboxThreadAvatarProps) => {
  const aiChatThreadRecord = useAtomFamilySelectorValue(
    aiChatThreadRecordFamilySelector,
    recordId,
  );

  if (!isDefined(aiChatThreadRecord)) {
    return fallback;
  }

  return <AiChatThreadAvatar thread={aiChatThreadRecord} size="sm" />;
};
