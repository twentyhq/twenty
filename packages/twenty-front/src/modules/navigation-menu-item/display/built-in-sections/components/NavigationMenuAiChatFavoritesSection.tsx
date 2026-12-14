import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';

import { useAiChatPageThreadId } from '@/ai-chat/hooks/useAiChatPageThreadId';
import { useAiChatThreadClick } from '@/ai-chat/threads/hooks/useAiChatThreadClick';
import { NavigationDrawerInboxFavoritesSection } from '@/inbox/components/NavigationDrawerInboxFavoritesSection';
import { inboxFavoriteThreadsSelector } from '@/inbox/states/selectors/inboxFavoriteThreadsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type NavigationMenuAiChatFavoritesSectionProps = {
  visibleItemLimit?: number | null;
  headerAction?: ReactNode;
};

export const NavigationMenuAiChatFavoritesSection = ({
  visibleItemLimit,
  headerAction,
}: NavigationMenuAiChatFavoritesSectionProps) => {
  const { t } = useLingui();
  const currentThreadId = useAiChatPageThreadId();
  const { handleThreadClick } = useAiChatThreadClick({
    shouldOpenInFullPage: true,
  });
  const inboxFavoriteThreads = useAtomStateValue(inboxFavoriteThreadsSelector);

  return (
    <NavigationDrawerInboxFavoritesSection
      label={t`Favorite chats`}
      threads={inboxFavoriteThreads}
      currentThreadId={currentThreadId}
      onThreadClick={handleThreadClick}
      visibleItemLimit={visibleItemLimit}
      headerAction={headerAction}
    />
  );
};
