import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { styled } from '@linaria/react';
import { type MouseEvent, useId } from 'react';
import { useLingui } from '@lingui/react/macro';
import { Key } from 'ts-key-enum';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';
import { useIsMobile } from 'twenty-ui/utilities';

import { InboxThreadActionsDropdown } from '@/inbox/components/InboxThreadActionsDropdown';
import { AiChatThreadActivityTime } from '@/ai-chat/threads/components/AiChatThreadActivityTime';
import { AiChatThreadAvatar } from '@/ai-chat/threads/components/AiChatThreadAvatar';
import { InboxThreadChannelIcon } from '@/inbox/components/InboxThreadChannelIcon';
import { AiChatThreadRow } from '@/ai-chat/threads/components/AiChatThreadRow';
import { AiChatThreadSubtitle } from '@/ai-chat/threads/components/AiChatThreadSubtitle';
import { AiChatThreadTitle } from '@/ai-chat/threads/components/AiChatThreadTitle';
import { useAiChatThreadSubtitleContent } from '@/ai-chat/threads/hooks/useAiChatThreadSubtitleContent';
import { useAiChatThreadDisplayLabel } from '@/ai-chat/threads/hooks/useAiChatThreadDisplayLabel';
import { useAiChatThreadRename } from '@/ai-chat/threads/hooks/useAiChatThreadRename';
import { useInboxThreadTriage } from '@/inbox/hooks/useInboxThreadTriage';
import { aiChatThreadIsStreamingFamilySelector } from '@/ai-chat/states/selectors/aiChatThreadIsStreamingFamilySelector';
import { useIsInboxThreadIconPickerOpen } from '@/inbox/hooks/useIsInboxThreadIconPickerOpen';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { type AiChatThreadRowVariant } from '@/ai-chat/threads/types/AiChatThreadRowVariant';
import { getCommandMenuDropdownIdFromCommandMenuId } from '@/command-menu-item/utils/getCommandMenuDropdownIdFromCommandMenuId';
import { TextInput } from '@/ui/input/components/TextInput';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

const StyledActivityTime = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

type InboxThreadListItemProps = {
  thread: AiChatThreadRecord;
  variant?: AiChatThreadRowVariant;
  isSelected: boolean;
  isChecked?: boolean;
  onClick: (
    thread: AiChatThreadRecord,
    event: MouseEvent<HTMLDivElement>,
  ) => void;
  onCheckboxClick?: (
    thread: AiChatThreadRecord,
    event: MouseEvent<HTMLDivElement>,
  ) => void;
  onContextMenu?: (
    thread: AiChatThreadRecord,
    event: MouseEvent<HTMLDivElement>,
  ) => void;
  onDetach?: () => void;
};

export const InboxThreadListItem = ({
  thread,
  variant = 'default',
  isSelected,
  isChecked = false,
  onClick,
  onCheckboxClick,
  onContextMenu,
  onDetach,
}: InboxThreadListItemProps) => {
  const { t } = useLingui();
  const displayLabel = useAiChatThreadDisplayLabel({
    thread,
    fallbackLabel: t`Untitled`,
  });
  const {
    isRenaming,
    draftTitle,
    setDraftTitle,
    startRename,
    cancelRename,
    commitRename,
  } = useAiChatThreadRename(thread);

  const actionsInstanceId = useId();
  const itemMenuDropdownId =
    getCommandMenuDropdownIdFromCommandMenuId(actionsInstanceId);
  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    itemMenuDropdownId,
  );
  const iconPickerDropdownId = `inbox-thread-icon-picker-${actionsInstanceId}`;
  const isIconPickerOpen = useIsInboxThreadIconPickerOpen(iconPickerDropdownId);
  const { status: triageStatus } = useInboxThreadTriage({
    threadId: thread.id,
  });
  const aiChatThreadIsStreaming = useAtomFamilySelectorValue(
    aiChatThreadIsStreamingFamilySelector,
    { threadId: thread.id },
  );
  const { hasContent: hasSubtitleContent } =
    useAiChatThreadSubtitleContent(thread);
  const isMobile = useIsMobile();
  const isCompact = variant === 'compact';
  const shouldShowTriageActions = !isCompact && !isMobile;
  const shouldShowMore =
    !shouldShowTriageActions ||
    isDefined(onDetach) ||
    isDefined(thread.deletedAt) ||
    !isDefined(triageStatus) ||
    triageStatus === 'open';

  return (
    <AiChatThreadRow
      variant={variant}
      id={thread.id}
      label={displayLabel}
      isSelected={isSelected}
      isChecked={isChecked}
      isEditing={isRenaming}
      isActionMenuOpen={isDropdownOpen || isIconPickerOpen}
      isStreaming={aiChatThreadIsStreaming}
      onClick={(event) => onClick(thread, event)}
      onCheckboxClick={
        isDefined(onCheckboxClick)
          ? (event) => onCheckboxClick(thread, event)
          : undefined
      }
      onContextMenu={
        isDefined(onContextMenu)
          ? (event) => onContextMenu(thread, event)
          : undefined
      }
      avatar={
        <AiChatThreadAvatar thread={thread} size={isCompact ? 'md' : 'lg'} />
      }
      title={
        isRenaming ? (
          <TextInput
            value={draftTitle}
            onChange={setDraftTitle}
            onClick={(event) => event.stopPropagation()}
            onFocus={(event) => event.target.select()}
            onBlur={() => commitRename(draftTitle)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || event.keyCode === 229) {
                return;
              }
              if (event.key === Key.Enter) {
                event.preventDefault();
                void commitRename(draftTitle);
                return;
              }
              if (event.key === Key.Escape) {
                event.preventDefault();
                cancelRename();
              }
            }}
            sizeVariant="sm"
            fullWidth
            autoFocus
            aria-label={t`Rename chat`}
          />
        ) : (
          <AiChatThreadTitle thread={thread} />
        )
      }
      activityTime={
        !isRenaming && (
          <StyledActivityTime>
            <InboxThreadChannelIcon thread={thread} />
            <AiChatThreadActivityTime thread={thread} variant={variant} />
          </StyledActivityTime>
        )
      }
      subtitle={
        !isCompact || hasSubtitleContent ? (
          <AiChatThreadSubtitle
            thread={thread}
            size={isCompact ? 'md' : 'sm'}
          />
        ) : undefined
      }
      actions={
        <InboxThreadActionsDropdown
          thread={thread}
          instanceId={actionsInstanceId}
          iconPickerDropdownId={iconPickerDropdownId}
          onRenameRequested={startRename}
          onDetach={onDetach}
          shouldShowTriageActions={shouldShowTriageActions}
          shouldShowMore={shouldShowMore}
        />
      }
    />
  );
};
