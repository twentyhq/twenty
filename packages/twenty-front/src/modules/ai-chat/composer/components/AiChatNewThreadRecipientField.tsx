import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type MouseEvent, useId, useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';
import { FormFieldRow } from 'twenty-ui/components/input';
import { Avatar } from 'twenty-ui/primitives/data-display';
import {
  type AutocompleteInputProps,
  Autocomplete,
  Input,
} from 'twenty-ui/primitives/input';
import { VisuallyHidden } from 'twenty-ui/primitives/accessibility';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { AiChatChannelIcon } from '@/ai-chat/threads/components/AiChatChannelIcon';
import { AiChatAssistantAvatar } from '@/ai-chat/components/AiChatAssistantAvatar';
import { ChatRecipientChip } from '@/chat/components/ChatRecipientChip';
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
import { useChipSelection } from '@/ui/input/hooks/useChipSelection';
import { useChipSelectionKeyDown } from '@/ui/input/hooks/useChipSelectionKeyDown';
import { useChipSelectionNavigation } from '@/ui/input/hooks/useChipSelectionNavigation';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { usePushFocusItemToFocusStack } from '@/ui/utilities/focus/hooks/usePushFocusItemToFocusStack';
import { useRemoveFocusItemFromFocusStackById } from '@/ui/utilities/focus/hooks/useRemoveFocusItemFromFocusStackById';
import { useRemoveFocusItemFromFocusStackOnUnmount } from '@/ui/utilities/focus/hooks/useRemoveFocusItemFromFocusStackOnUnmount';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { isKeyboardEventComposing } from '@/ui/utilities/hotkey/utils/isKeyboardEventComposing';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const ADD_RECIPIENTS_INPUT_MIN_WIDTH_PX = 80;

const StyledRecipients = styled.div`
  align-items: center;
  cursor: text;
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledAddRecipientsContainer = styled.div`
  cursor: text;
  display: flex;
  flex: 1 0 ${ADD_RECIPIENTS_INPUT_MIN_WIDTH_PX}px;
  min-height: ${themeCssVariables.spacing[8]};
  min-width: 0;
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
  const {
    chipSelectionAnnouncement,
    selectedChipIndices,
    selectionFocusIndex,
    selectionAnchorIndex,
    clearChipSelection,
    selectChipRange,
    selectChipAtIndex,
    toggleChipSelectionAtIndex,
    extendChipSelectionToIndex,
    removeSelectedChips,
  } = useChipSelection({
    chipKeys,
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
    onRemoveChipIndices: (chipIndices) => {
      const removedChipKeys = new Set(
        chipIndices.map((chipIndex) => chipKeys[chipIndex]),
      );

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
    },
  });
  const { moveChipSelection, extendChipSelection } = useChipSelectionNavigation(
    {
      chipKeys,
      selectionFocusIndex,
      selectionAnchorIndex,
      selectChipRange,
      clearChipSelection,
    },
  );
  const { handleChipSelectionKeyDown } = useChipSelectionKeyDown({
    chipKeys,
    selectedChipIndices,
    selectionFocusIndex,
    clearChipSelection,
    removeSelectedChips,
    moveChipSelection,
    extendChipSelection,
  });
  const selectedChipKeys = new Set(
    selectedChipIndices.map((chipIndex) => chipKeys[chipIndex]),
  );
  const isChipSelected = (chipKey: string) => selectedChipKeys.has(chipKey);

  const selectChip = (chipKey: string) => {
    addRecipientsInputRef.current?.focus();
    selectChipAtIndex(chipKeys.indexOf(chipKey));
  };

  const toggleChipSelection = (chipKey: string) => {
    addRecipientsInputRef.current?.focus();
    toggleChipSelectionAtIndex(chipKeys.indexOf(chipKey));
  };

  const extendChipSelectionTo = (chipKey: string) => {
    addRecipientsInputRef.current?.focus();
    extendChipSelectionToIndex(chipKeys.indexOf(chipKey));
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

  const focusAddRecipientsInput = () => {
    addRecipientsInputRef.current?.focus();
  };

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
    setSearchWhenSuggestionsClosed(search);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    clearChipSelection();
    resetVisibleSuggestionCount();
  };

  const handleAddRecipientsInputBlur = () => {
    removeFocusItemFromFocusStackById({ focusId: addRecipientsInputFocusId });
    clearChipSelection();
    handleSuggestionsClose();
    closeDropdown(suggestionsDropdownId);
    setSearch('');
  };

  const handleAddRecipientsInputKeyDown: AutocompleteInputProps['onKeyDown'] = (
    event,
  ) => {
    if (
      isKeyboardEventComposing(event.nativeEvent) ||
      event.ctrlKey ||
      event.metaKey ||
      (event.key === 'Escape' && isDropdownOpen)
    ) {
      return;
    }

    const inputElement = event.currentTarget;
    const chipSelectionKeyDownResult = handleChipSelectionKeyDown({
      key: event.key,
      isShiftPressed: event.shiftKey,
      isRepeat: event.repeat,
      isInputEmpty: !isNonEmptyString(inputElement.value),
      isCaretAtStart:
        inputElement.selectionStart === 0 && inputElement.selectionEnd === 0,
    });

    if (!chipSelectionKeyDownResult.isHandled) {
      return;
    }

    event.preventDefault();
    event.preventBaseUIHandler();
  };

  const handleRecipientsMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) {
      return;
    }

    event.preventDefault();
    focusAddRecipientsInput();
    openSuggestions();
  };

  return (
    <AutocompleteRoot
      dropdownId={suggestionsDropdownId}
      items={suggestionIds}
      value={search}
      openOnInputClick
      onValueChange={handleSearchChange}
      onClose={handleSuggestionsClose}
    >
      <AiChatNewThreadRecipientFieldFocusEffect
        inputRef={addRecipientsInputRef}
        suggestionsDropdownId={suggestionsDropdownId}
      />
      <FormFieldRow aria-label={t`Recipients`} contentPaddingInline={0}>
        <Autocomplete.InputGroup
          render={<StyledRecipients onMouseDown={handleRecipientsMouseDown} />}
        >
          {recipients.isAssistantParticipant && (
            <ChatRecipientChip
              label={assistantName}
              avatar={<AiChatAssistantAvatar size={14} />}
              isSelected={isChipSelected(
                AI_CHAT_ASSISTANT_RECIPIENT_SUGGESTION_ID,
              )}
              onSelect={() =>
                selectChip(AI_CHAT_ASSISTANT_RECIPIENT_SUGGESTION_ID)
              }
              onToggleSelection={() =>
                toggleChipSelection(AI_CHAT_ASSISTANT_RECIPIENT_SUGGESTION_ID)
              }
              onExtendSelectionTo={() =>
                extendChipSelectionTo(AI_CHAT_ASSISTANT_RECIPIENT_SUGGESTION_ID)
              }
              onRemove={() => {
                focusAddRecipientsInput();
                setRecipients((current) => ({
                  ...current,
                  isAssistantParticipant: false,
                }));
              }}
            />
          )}
          {recipientWorkspaceMembers.map((workspaceMember) => {
            const label = getWorkspaceMemberNameOrEmail(workspaceMember);

            return (
              <ChatRecipientChip
                key={workspaceMember.id}
                label={label}
                isSelected={isChipSelected(workspaceMember.id)}
                onSelect={() => selectChip(workspaceMember.id)}
                onToggleSelection={() =>
                  toggleChipSelection(workspaceMember.id)
                }
                onExtendSelectionTo={() =>
                  extendChipSelectionTo(workspaceMember.id)
                }
                avatar={
                  <Avatar
                    name={label}
                    colorSeed={workspaceMember.id}
                    src={getAbsoluteImageUrl(workspaceMember.avatarUrl)}
                    size="sm"
                    shape="circle"
                  />
                }
                onRemove={() => {
                  focusAddRecipientsInput();
                  setRecipients((current) => ({
                    ...current,
                    recipientWorkspaceMemberIds:
                      current.recipientWorkspaceMemberIds.filter(
                        (recipientId) => recipientId !== workspaceMember.id,
                      ),
                  }));
                }}
              />
            );
          })}
          {isDefined(aiChatChannel) && (
            <ChatRecipientChip
              label={aiChatChannel.name}
              isSelected={isChipSelected(aiChatChannel.id)}
              onSelect={() => selectChip(aiChatChannel.id)}
              onToggleSelection={() => toggleChipSelection(aiChatChannel.id)}
              onExtendSelectionTo={() =>
                extendChipSelectionTo(aiChatChannel.id)
              }
              avatar={
                <AiChatChannelIcon
                  channel={aiChatChannel}
                  size={theme.icon.size.sm}
                />
              }
              onRemove={() => {
                focusAddRecipientsInput();
                setRecipients((current) => ({ ...current, channelId: null }));
              }}
            />
          )}
          <StyledAddRecipientsContainer onMouseDown={handleRecipientsMouseDown}>
            <Autocomplete.Input
              ref={addRecipientsInputRef}
              type="text"
              autoComplete="off"
              spellCheck={false}
              aria-label={t`Add people or a channel`}
              placeholder={t`Add people or a channel`}
              render={<Input variant="plain" hasFocusRing={false} />}
              onFocus={handleAddRecipientsInputFocus}
              onBlur={handleAddRecipientsInputBlur}
              onKeyDown={handleAddRecipientsInputKeyDown}
            />
          </StyledAddRecipientsContainer>
        </Autocomplete.InputGroup>
      </FormFieldRow>
      <VisuallyHidden role="status">{chipSelectionAnnouncement}</VisuallyHidden>
      <AiChatNewThreadRecipientPicker
        isAssistantSuggested={isAssistantSuggested}
        suggestedWorkspaceMembers={suggestedWorkspaceMembers}
        suggestedChannels={suggestedChannels}
        hasMoreSuggestions={hasMoreSuggestions}
        onShowMoreSuggestions={showMoreSuggestions}
        onPick={() => setSearch('')}
      />
    </AutocompleteRoot>
  );
};
