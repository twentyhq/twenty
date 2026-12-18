import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Button } from 'twenty-ui/primitives/input';

import { useRecentInboxThreads } from '@/inbox/hooks/useRecentInboxThreads';
import { SidePanelAiChatPickerList } from '@/side-panel/pages/search-ai-chats/components/SidePanelAiChatPickerList';
import { SidePanelAiChatPickerLoadMoreFooter } from '@/side-panel/pages/search-ai-chats/components/SidePanelAiChatPickerLoadMoreFooter';
import { aiChatPickerOpeningThreadIdComponentState } from '@/side-panel/pages/search-ai-chats/states/aiChatPickerOpeningThreadIdComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

type SidePanelAiChatPickerRecentChatsProps = {
  isSearchPending: boolean;
};

export const SidePanelAiChatPickerRecentChats = ({
  isSearchPending,
}: SidePanelAiChatPickerRecentChatsProps) => {
  const { t } = useLingui();
  const { threads, isLoading, hasNextPage, fetchMoreThreads, isLoadingMore } =
    useRecentInboxThreads();
  const aiChatPickerOpeningThreadId = useAtomComponentStateValue(
    aiChatPickerOpeningThreadIdComponentState,
  );

  return (
    <SidePanelAiChatPickerList
      threads={threads}
      isLoading={isSearchPending || isLoading}
      loadingLabel={
        isSearchPending ? t`Searching chats...` : t`Loading chats...`
      }
      noResultsText={t`No chats yet`}
      footer={
        hasNextPage ? (
          <SidePanelAiChatPickerLoadMoreFooter isLoadingMore={isLoadingMore}>
            <Button
              fullWidth
              variant="ghost"
              disabled={isDefined(aiChatPickerOpeningThreadId)}
              onClick={fetchMoreThreads}
            >
              {t`Load more chats`}
            </Button>
          </SidePanelAiChatPickerLoadMoreFooter>
        ) : undefined
      }
    />
  );
};
