import styled from '@emotion/styled';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { t } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-sdk/utils';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { LightButton, SearchInput } from 'twenty-ui/components/input';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { IconMessage, IconUser, IconUsers } from 'twenty-ui/icon';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { INSTAGRAM_CHAT_OPTIONS_PAGE_SIZE } from 'src/constants/instagram-chat-options-page-size.constant';
import { INSTAGRAM_SELECTED_CHATS_MAX_COUNT } from 'src/constants/instagram-selected-chats-max-count.constant';
import { InstagramChatPickerSkeleton } from 'src/front-components/components/InstagramChatPickerSkeleton';
import { OnMountEffect } from 'src/front-components/components/OnMountEffect';
import { fetchInstagramChatOptions } from 'src/front-components/utils/fetch-instagram-chat-options.util';
import { filterInstagramChatsByName } from 'src/front-components/utils/filter-instagram-chats-by-name.util';
import { getUnlistedSelectedInstagramChats } from 'src/front-components/utils/get-unlisted-selected-instagram-chats.util';
import { loadMoreInstagramChatOptions } from 'src/front-components/utils/load-more-instagram-chat-options.util';
import { toggleInstagramChatSelection } from 'src/front-components/utils/toggle-instagram-chat-selection.util';
import { type InstagramChatOption } from 'src/types/instagram-chat-option.type';
import { type InstagramChatOptionsPage } from 'src/types/instagram-chat-options-page.type';
import { type InstagramSelectedChat } from 'src/types/instagram-selected-chat.type';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[2]};
`;

const StyledList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing['0.5']};
  max-height: 320px;
  overflow-y: auto;
`;

const StyledFooter = styled.div`
  align-items: center;
  display: flex;
  gap: ${() => themeCssVariables.spacing[2]};
  justify-content: space-between;
  min-height: ${() => themeCssVariables.spacing[6]};
`;

type InstagramChatPickerState =
  | { step: 'loading' }
  | { step: 'unavailable' }
  | { step: 'ready'; page: InstagramChatOptionsPage };

const toSelectedChats = (chat: InstagramChatOption): InstagramSelectedChat[] =>
  chat.chatIds.map((id) => ({ id, name: chat.name }));

type InstagramChatPickerProps = {
  connectedAccountId: string;
  selectedChats: InstagramSelectedChat[];
  onChange: (selectedChats: InstagramSelectedChat[]) => void;
};

export const InstagramChatPicker = ({
  connectedAccountId,
  selectedChats,
  onChange,
}: InstagramChatPickerProps) => {
  const [state, setState] = useState<InstagramChatPickerState>({
    step: 'loading',
  });
  const [limit, setLimit] = useState(INSTAGRAM_CHAT_OPTIONS_PAGE_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [search, setSearch] = useState('');

  const loadFirstChats = async () => {
    try {
      setState({
        step: 'ready',
        page: await fetchInstagramChatOptions({ connectedAccountId, limit }),
      });
    } catch {
      setState({ step: 'unavailable' });
    }
  };

  const handleRetry = async () => {
    setState({ step: 'loading' });
    await loadFirstChats();
  };

  const handleLoadMore = async () => {
    setIsLoadingMore(true);

    const requestedLimit = limit + INSTAGRAM_CHAT_OPTIONS_PAGE_SIZE;
    const page = await loadMoreInstagramChatOptions({
      connectedAccountId,
      limit: requestedLimit,
    });

    if (isDefined(page)) {
      setLimit(requestedLimit);
      setState({ step: 'ready', page });
    }

    setIsLoadingMore(false);
  };

  const visibleChats =
    state.step === 'ready'
      ? filterInstagramChatsByName({ chats: state.page.chats, search })
      : [];
  const selectedChatIds = new Set(selectedChats.map((chat) => chat.id));
  const isChatSelected = (chat: InstagramChatOption): boolean =>
    toSelectedChats(chat).some(({ id }) => selectedChatIds.has(id));
  const unlistedSelectedChats =
    state.step === 'ready'
      ? getUnlistedSelectedInstagramChats({
          selectedChats,
          listedChatIds: state.page.chats.flatMap((chat) => chat.chatIds),
        })
      : [];
  const selectedConversationCount =
    state.step === 'ready'
      ? state.page.chats.filter(isChatSelected).length +
        unlistedSelectedChats.length
      : selectedChats.length;
  const visibleUnlistedSelectedChats = filterInstagramChatsByName({
    chats: unlistedSelectedChats,
    search,
  });
  const isSelectionFull =
    selectedChats.length >= INSTAGRAM_SELECTED_CHATS_MAX_COUNT;

  return (
    <StyledContainer>
      <OnMountEffect onMount={loadFirstChats} />
      <SearchInput
        aria-label={t('Search conversations')}
        placeholder={t('Search conversations')}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {state.step === 'loading' && <InstagramChatPickerSkeleton />}
      {state.step === 'unavailable' && (
        <InlineBanner
          layout="compact"
          status="error"
          fullWidth
          action={
            <InlineBanner.Action onClick={handleRetry}>
              {t('Retry')}
            </InlineBanner.Action>
          }
        >
          {t('Could not load your Instagram conversations.')}
        </InlineBanner>
      )}
      {state.step === 'ready' && (
        <>
          {visibleChats.length === 0 &&
          visibleUnlistedSelectedChats.length === 0 ? (
            <Text size="sm" color="tertiary">
              {t('No conversation found.')}
            </Text>
          ) : (
            <StyledList role="group" aria-label={t('Conversations')}>
              {visibleChats.map((chat) => {
                const isSelected = isChatSelected(chat);

                return (
                  <ListItemButton
                    key={chat.id}
                    role="checkbox"
                    aria-checked={isSelected}
                    indicator="checkbox"
                    selected={isSelected}
                    disabled={!isSelected && isSelectionFull}
                    startIcon={chat.isGroup ? <IconUsers /> : <IconUser />}
                    description={
                      isDefined(chat.lastMessageAt)
                        ? new Date(chat.lastMessageAt).toLocaleDateString(
                            undefined,
                            { day: 'numeric', month: 'short', year: 'numeric' },
                          )
                        : undefined
                    }
                    descriptionPlacement="end"
                    onClick={() =>
                      onChange(
                        toggleInstagramChatSelection({
                          selectedChats,
                          chats: toSelectedChats(chat),
                        }),
                      )
                    }
                  >
                    {chat.name}
                  </ListItemButton>
                );
              })}
              {visibleUnlistedSelectedChats.map((chat) => (
                <ListItemButton
                  key={chat.id}
                  role="checkbox"
                  aria-checked
                  indicator="checkbox"
                  selected
                  startIcon={<IconMessage />}
                  description={t('Older conversation')}
                  descriptionPlacement="end"
                  onClick={() =>
                    onChange(
                      toggleInstagramChatSelection({
                        selectedChats,
                        chats: [chat],
                      }),
                    )
                  }
                >
                  {isNonEmptyString(chat.name)
                    ? chat.name
                    : t('Conversation not listed above')}
                </ListItemButton>
              ))}
            </StyledList>
          )}
          <StyledFooter>
            <Text size="sm" color="tertiary" aria-live="polite">
              {isSelectionFull
                ? t('{count} selected, the most that can be imported', {
                    count: selectedConversationCount,
                  })
                : t('{count} selected', { count: selectedConversationCount })}
            </Text>
            {state.page.hasMore && (
              <LightButton
                size="sm"
                onClick={handleLoadMore}
                loading={isLoadingMore}
                disabled={isLoadingMore}
              >
                {t('Load more')}
              </LightButton>
            )}
          </StyledFooter>
        </>
      )}
    </StyledContainer>
  );
};
