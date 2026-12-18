import { IconMessage } from 'twenty-ui/icon';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useId } from 'react';
import {
  INBOX_ATTENTION_LEVEL,
  type InboxAttentionLevel,
} from 'twenty-shared/ai';

import { aiChatThreadViewVisitFamilyState } from '@/ai-chat/states/view/aiChatThreadViewVisitFamilyState';
import { InboxThreadActionsDropdown } from '@/inbox/components/InboxThreadActionsDropdown';
import { INBOX_ATTENTION_LEVEL_LABELS } from '@/inbox/constants/InboxAttentionLevelLabels';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';
import { useAiChatThreadRename } from '@/ai-chat/threads/hooks/useAiChatThreadRename';
import { useAiChatThreadDisplayLabel } from '@/ai-chat/threads/hooks/useAiChatThreadDisplayLabel';
import { getCommandMenuDropdownIdFromCommandMenuId } from '@/command-menu-item/utils/getCommandMenuDropdownIdFromCommandMenuId';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { NavigationDrawerInput } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerInput';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { type InboxThreadListItemData } from '@/inbox/types/InboxThreadListItemData';
import { NavigationMenuTabFirstItemOpenEffect } from '@/navigation-menu-item/display/effect-components/NavigationMenuTabFirstItemOpenEffect';

type NavigationDrawerInboxThreadItemProps = {
  thread: InboxThreadListItemData;
  attentionLevel: InboxAttentionLevel;
  isActive: boolean;
  onClick: (thread: InboxThreadListItemData) => void;
};

export const NavigationDrawerInboxThreadItem = ({
  thread,
  attentionLevel,
  isActive,
  onClick,
}: NavigationDrawerInboxThreadItemProps) => {
  const { t } = useLingui();
  const isExpanded = useIsNavigationDrawerContentExpanded();
  const {
    isRenaming,
    draftTitle,
    setDraftTitle,
    startRename,
    cancelRename,
    commitRename,
  } = useAiChatThreadRename(thread);

  const isDeleted = isNonEmptyString(thread.deletedAt);
  const hasAttention = attentionLevel !== INBOX_ATTENTION_LEVEL.NONE;
  const aiChatThreadViewVisit = useAtomFamilyStateValue(
    aiChatThreadViewVisitFamilyState,
    { threadId: thread.id },
  );
  const displayLabel = useAiChatThreadDisplayLabel({
    thread,
    fallbackLabel: t`New chat`,
  });
  const actionsInstanceId = useId();
  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    getCommandMenuDropdownIdFromCommandMenuId(actionsInstanceId),
  );
  if (isRenaming && isExpanded) {
    return (
      <NavigationDrawerInput
        value={draftTitle}
        onChange={setDraftTitle}
        onSubmit={commitRename}
        onCancel={cancelRename}
        onClickOutside={(_event, value) => commitRename(value)}
        placeholder={t`Chat name`}
      />
    );
  }

  return (
    <>
      {!isDeleted && (
        <NavigationMenuTabFirstItemOpenEffect onOpen={() => onClick(thread)} />
      )}
      <NavigationDrawerItem
        Icon={isExpanded ? undefined : IconMessage}
        iconAccessory={
          hasAttention && !isExpanded ? (
            <StyledNavigationDrawerAttentionDot
              data-attention-level={attentionLevel}
              aria-hidden="true"
            />
          ) : undefined
        }
        trailingIcon={
          hasAttention ? (
            <StyledNavigationDrawerAttentionDot
              data-attention-level={attentionLevel}
              data-placement="inline"
              aria-hidden="true"
            />
          ) : undefined
        }
        accessibleSecondaryLabel={
          hasAttention
            ? t(INBOX_ATTENTION_LEVEL_LABELS[attentionLevel])
            : undefined
        }
        label={displayLabel}
        active={isActive}
        onClick={() => onClick(thread)}
        variant={isDeleted ? 'tertiary' : 'default'}
        isUnread={aiChatThreadViewVisit?.isKeptUnread ?? thread.isUnread}
        isRightOptionsDropdownOpen={isDropdownOpen}
        rightOptions={
          <InboxThreadActionsDropdown
            thread={thread}
            instanceId={actionsInstanceId}
            onRenameRequested={startRename}
          />
        }
      />
    </>
  );
};
