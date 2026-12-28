import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { styled } from '@linaria/react';
import { useId } from 'react';
import { useLingui } from '@lingui/react/macro';
import { Key } from 'ts-key-enum';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { themeCssVariables } from 'twenty-ui/theme';

import { InboxThreadActionsDropdown } from '@/inbox/components/InboxThreadActionsDropdown';
import { AiChatThreadActivityTime } from '@/ai-chat/threads/components/AiChatThreadActivityTime';
import { InboxThreadChannelIcon } from '@/inbox/components/InboxThreadChannelIcon';
import { AiChatThreadRow } from '@/ai-chat/threads/components/AiChatThreadRow';
import { AiChatThreadSubtitle } from '@/ai-chat/threads/components/AiChatThreadSubtitle';
import { AiChatThreadTitle } from '@/ai-chat/threads/components/AiChatThreadTitle';
import { useAiChatThreadSubtitleContent } from '@/ai-chat/threads/hooks/useAiChatThreadSubtitleContent';
import { useAiChatThreadDisplayLabel } from '@/ai-chat/threads/hooks/useAiChatThreadDisplayLabel';
import { useAiChatThreadRename } from '@/ai-chat/threads/hooks/useAiChatThreadRename';
import { aiChatThreadIsStreamingFamilySelector } from '@/ai-chat/states/selectors/aiChatThreadIsStreamingFamilySelector';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { getCommandMenuDropdownIdFromCommandMenuId } from '@/command-menu-item/utils/getCommandMenuDropdownIdFromCommandMenuId';
import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { useRecordChipData } from '@/object-record/hooks/useRecordChipData';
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
  isSelected: boolean;
  onClick: (thread: AiChatThreadRecord) => void;
  onDetach?: () => void;
};

export const InboxThreadListItem = ({
  thread,
  isSelected,
  onClick,
  onDetach,
}: InboxThreadListItemProps) => {
  const { t } = useLingui();
  const displayLabel = useAiChatThreadDisplayLabel({ thread });
  const { recordChipData } = useRecordChipData({
    objectNameSingular: StandardObjectNameSingular.InboxThread,
    record: thread,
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
  const aiChatThreadIsStreaming = useAtomFamilySelectorValue(
    aiChatThreadIsStreamingFamilySelector,
    { threadId: thread.id },
  );
  const { hasContent: hasSubtitleContent } =
    useAiChatThreadSubtitleContent(thread);

  return (
    <AiChatThreadRow
      label={displayLabel}
      isSelected={isSelected}
      isEditing={isRenaming}
      isActionMenuOpen={isDropdownOpen}
      isStreaming={aiChatThreadIsStreaming}
      onClick={() => onClick(thread)}
      avatar={
        <RecordAvatar
          recordChipData={{ ...recordChipData, name: displayLabel }}
          size="md"
        />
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
          <AiChatThreadTitle thread={thread} displayLabel={displayLabel} />
        )
      }
      activityTime={
        !isRenaming && (
          <StyledActivityTime>
            <InboxThreadChannelIcon thread={thread} />
            <AiChatThreadActivityTime thread={thread} />
          </StyledActivityTime>
        )
      }
      subtitle={
        hasSubtitleContent ? (
          <AiChatThreadSubtitle thread={thread} />
        ) : undefined
      }
      actions={
        <InboxThreadActionsDropdown
          thread={thread}
          instanceId={actionsInstanceId}
          onRenameRequested={startRename}
          onDetach={onDetach}
        />
      }
    />
  );
};
