import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type MouseEvent, useId, useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';
import { FormFieldRow } from 'twenty-ui/components/input';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { Autocomplete, ChipsCombobox } from 'twenty-ui/primitives/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { AiChatChannelIcon } from '@/ai-chat/threads/components/AiChatChannelIcon';
import { AiChatAssistantAvatar } from '@/ai-chat/components/AiChatAssistantAvatar';
import { AiChatNewThreadRecipientFieldFocusEffect } from '@/ai-chat/composer/components/AiChatNewThreadRecipientFieldFocusEffect';
import { AiChatNewThreadRecipientPicker } from '@/ai-chat/composer/components/AiChatNewThreadRecipientPicker';
import { AI_CHAT_ASSISTANT_RECIPIENT_SUGGESTION_ID } from '@/ai-chat/composer/constants/AiChatAssistantRecipientSuggestionId';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { useAiChatNewThreadRecipientSuggestions } from '@/ai-chat/composer/hooks/useAiChatNewThreadRecipientSuggestions';
import { aiChatChannelFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatChannelFamilySelector';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { AutocompleteRoot } from '@/ui/input/components/AutocompleteRoot';
import { useRecipientChipAnnouncements } from '@/ui/input/hooks/useRecipientChipAnnouncements';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { usePushFocusItemToFocusStack } from '@/ui/utilities/focus/hooks/usePushFocusItemToFocusStack';
import { useRemoveFocusItemFromFocusStackById } from '@/ui/utilities/focus/hooks/useRemoveFocusItemFromFocusStackById';
import { useRemoveFocusItemFromFocusStackOnUnmount } from '@/ui/utilities/focus/hooks/useRemoveFocusItemFromFocusStackOnUnmount';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const StyledRecipients = styled.div`
  flex: 1;
  min-height: ${themeCssVariables.spacing[8]};
  padding-inline-end: ${themeCssVariables.spacing[2]};
`;

export const AiChatNewThreadRecipientField = () => {
  const { t } = useLingui();
  const { displayName: assistantName } = useAiChatAssistantProfile();
  const theme = useTheme();
  const instanceId = useId();
  const suggestionsDropdownId = `ai-chat-new-thread-recipients-${instanceId}`;
  const addRecipientsInputFocusId = `${suggestionsDropdownId}-input`;
  const addRecipientsInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [isAssistantHighlighted, setIsAssistantHighlighted] = useState(false);
  const [isAssistantChipHovered, setIsAssistantChipHovered] = useState(false);
  const [searchWhenSuggestionsClosed, setSearchWhenSuggestionsClosed] =
    useState('');
  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    suggestionsDropdownId,
  );
  const { openDropdown } = useOpenDropdown();
  const { closeDropdown } = useCloseDropdown();
  const { pushFocusItemToFocusStack } = usePushFocusItemToFocusStack();
  const { removeFocusItemFromFocusStackById } =
    useRemoveFocusItemFromFocusStackById();
  const newAiChatThreadId = useAtomStateValue(newAiChatThreadIdState);
  const [recipients, setRecipients] = useAtomFamilyState(
    aiChatComposerNewThreadRecipientsFamilyState,
    newAiChatThreadId,
  );
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );
  const aiChatChannel = useAtomFamilySelectorValue(
    aiChatChannelFamilySelector,
    recipients.channelId,
  );
  const recipientWorkspaceMembers = currentWorkspaceMembers.filter(({ id }) =>
    recipients.recipientWorkspaceMemberIds.includes(id),
  );
  const chipKeys = [
    ...(recipients.isAssistantParticipant
      ? [AI_CHAT_ASSISTANT_RECIPIENT_SUGGESTION_ID]
      : []),
    ...recipientWorkspaceMembers.map(({ id }) => id),
    ...(isDefined(aiChatChannel) ? [aiChatChannel.id] : []),
  ];
  const { getSelectionAnnouncement, getRemovalAnnouncement } =
    useRecipientChipAnnouncements({
      getChipLabel: (chipKey) => {
        if (chipKey === AI_CHAT_ASSISTANT_RECIPIENT_SUGGESTION_ID) {
          return assistantName;
        }

        if (chipKey === aiChatChannel?.id) {
          return aiChatChannel.name;
        }

        const workspaceMember = recipientWorkspaceMembers.find(
          ({ id }) => id === chipKey,
        );

        return isDefined(workspaceMember)
          ? getWorkspaceMemberNameOrEmail(workspaceMember)
          : chipKey;
      },
    });

  const removeRecipients = (chipKeys: string[]) => {
    const removedChipKeys = new Set(chipKeys);

    setRecipients((current) => ({
      ...current,
      isAssistantParticipant:
        current.isAssistantParticipant &&
        !removedChipKeys.has(AI_CHAT_ASSISTANT_RECIPIENT_SUGGESTION_ID),
      recipientWorkspaceMemberIds: current.recipientWorkspaceMemberIds.filter(
        (recipientId) => !removedChipKeys.has(recipientId),
      ),
      channelId:
        isDefined(current.channelId) && removedChipKeys.has(current.channelId)
          ? null
          : current.channelId,
    }));
  };

  const {
    isAssistantSuggested,
    suggestedWorkspaceMembers,
    suggestedChannels,
    suggestionIds,
    hasMoreSuggestions,
    showMoreSuggestions,
    resetVisibleSuggestionCount,
  } = useAiChatNewThreadRecipientSuggestions({
    search: isDropdownOpen ? search : searchWhenSuggestionsClosed,
  });

  useRemoveFocusItemFromFocusStackOnUnmount({
    focusId: addRecipientsInputFocusId,
    isEnabled: true,
  });

  const openSuggestions = () => {
    openDropdown({
      dropdownComponentInstanceIdFromProps: suggestionsDropdownId,
    });
  };

  const handleAddRecipientsInputFocus = () => {
    pushFocusItemToFocusStack({
      focusId: addRecipientsInputFocusId,
      component: {
        type: FocusComponentType.TEXT_INPUT,
        instanceId: addRecipientsInputFocusId,
      },
      globalHotkeysConfig: {
        enableGlobalHotkeysConflictingWithKeyboard: false,
      },
    });
  };

  const handleSuggestionsClose = () => {
    setIsAssistantHighlighted(false);
    setSearchWhenSuggestionsClosed(search);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    resetVisibleSuggestionCount();
  };

  const handleAddRecipientsInputBlur = () => {
    removeFocusItemFromFocusStackById({ focusId: addRecipientsInputFocusId });
    handleSuggestionsClose();
    closeDropdown(suggestionsDropdownId);
    setSearch('');
  };

  const handleRecipientsMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      openSuggestions();
    }
  };

  return (
    <AutocompleteRoot
      dropdownId={suggestionsDropdownId}
      items={suggestionIds}
      value={search}
      openOnInputClick
      onValueChange={handleSearchChange}
      onClose={handleSuggestionsClose}
      onItemHighlightedByUser={(id) =>
        setIsAssistantHighlighted(
          id === AI_CHAT_ASSISTANT_RECIPIENT_SUGGESTION_ID,
        )
      }
    >
      <AiChatNewThreadRecipientFieldFocusEffect
        inputRef={addRecipientsInputRef}
        suggestionsDropdownId={suggestionsDropdownId}
      />
      <FormFieldRow aria-label={t`Recipients`} contentPaddingInline={0}>
        <Autocomplete.InputGroup
          render={
            <ChipsCombobox.Root
              render={
                <StyledRecipients onMouseDown={handleRecipientsMouseDown} />
              }
              chipKeys={chipKeys}
              onRemoveChips={removeRecipients}
              getSelectionAnnouncement={getSelectionAnnouncement}
              getRemovalAnnouncement={getRemovalAnnouncement}
            />
          }
        >
          {recipients.isAssistantParticipant && (
            <ChipsCombobox.Chip
              chipKey={AI_CHAT_ASSISTANT_RECIPIENT_SUGGESTION_ID}
              startElement={
                <AiChatAssistantAvatar
                  size={14}
                  activity={isAssistantChipHovered ? 'idle' : 'static'}
                />
              }
              removeLabel={t`Remove ${assistantName}`}
              onPointerEnter={(event) =>
                setIsAssistantChipHovered(event.pointerType !== 'touch')
              }
              onPointerLeave={() => setIsAssistantChipHovered(false)}
            >
              {assistantName}
            </ChipsCombobox.Chip>
          )}
          {recipientWorkspaceMembers.map((workspaceMember) => {
            const label = getWorkspaceMemberNameOrEmail(workspaceMember);

            return (
              <ChipsCombobox.Chip
                key={workspaceMember.id}
                chipKey={workspaceMember.id}
                startElement={
                  <Avatar
                    name={label}
                    colorSeed={workspaceMember.id}
                    src={getAbsoluteImageUrl(workspaceMember.avatarUrl)}
                    size="sm"
                    shape="circle"
                  />
                }
                removeLabel={t`Remove ${label}`}
              >
                {label}
              </ChipsCombobox.Chip>
            );
          })}
          {isDefined(aiChatChannel) && (
            <ChipsCombobox.Chip
              chipKey={aiChatChannel.id}
              startElement={
                <AiChatChannelIcon
                  channel={aiChatChannel}
                  size={theme.icon.size.sm}
                />
              }
              removeLabel={t`Remove ${aiChatChannel.name}`}
            >
              {aiChatChannel.name}
            </ChipsCombobox.Chip>
          )}
          <Autocomplete.Input
            ref={addRecipientsInputRef}
            type="text"
            autoComplete="off"
            spellCheck={false}
            aria-label={t`Add people or a channel`}
            placeholder={t`Add people or a channel`}
            render={<ChipsCombobox.Input hasFocusRing={false} />}
            onFocus={handleAddRecipientsInputFocus}
            onBlur={handleAddRecipientsInputBlur}
          />
        </Autocomplete.InputGroup>
      </FormFieldRow>
      <AiChatNewThreadRecipientPicker
        isAssistantSuggested={isAssistantSuggested}
        isAssistantHighlighted={isAssistantHighlighted}
        suggestedWorkspaceMembers={suggestedWorkspaceMembers}
        suggestedChannels={suggestedChannels}
        hasMoreSuggestions={hasMoreSuggestions}
        onShowMoreSuggestions={showMoreSuggestions}
        onPick={() => setSearch('')}
      />
    </AutocompleteRoot>
  );
};
