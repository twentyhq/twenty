import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type MouseEvent, useId, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { parseThemeColor } from 'twenty-ui/utilities';

import { AiChatChannelIcon } from '@/ai-chat/threads/components/AiChatChannelIcon';
import { NavigationDrawerInboxChannelActionsDropdown } from '@/inbox/components/NavigationDrawerInboxChannelActionsDropdown';
import { NavigationDrawerInboxChannelNavigation } from '@/inbox/components/NavigationDrawerInboxChannelNavigation';
import { useAiChatChannelIcon } from '@/ai-chat/threads/hooks/useAiChatChannelIcon';
import { getAiChatChannelColor } from '@/ai-chat/threads/utils/getAiChatChannelColor';
import { useDeleteInboxChannel } from '@/inbox/hooks/useDeleteInboxChannel';
import { useIsInboxShowingDirectMessage } from '@/inbox/hooks/useIsInboxShowingDirectMessage';
import { useUpdateInboxChannel } from '@/inbox/hooks/useUpdateInboxChannel';
import { inboxSelectedChannelViewSelector } from '@/inbox/states/selectors/inboxSelectedChannelViewSelector';
import { type InboxChannelSummary } from '@/inbox/types/InboxChannelSummary';
import { IconPicker } from '@/ui/input/components/IconPicker';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { NavigationDrawerInput } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerInput';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { inboxRecordRouteObjectNamesSelector } from '@/ai-chat/states/selectors/inboxRecordRouteObjectNamesSelector';
import { isInboxPath } from '~/utils/isInboxPath';

const StyledIconPickerTrigger = styled.div`
  align-items: center;
  cursor: pointer;
  display: flex;
`;

const stopPropagation = (event: MouseEvent) => event.stopPropagation();

type NavigationDrawerInboxChannelItemProps = {
  channel: AiChatChannel;
  summary: InboxChannelSummary | undefined;
  destinationChannels: AiChatChannel[];
  canManage: boolean;
};

export const NavigationDrawerInboxChannelItem = ({
  channel,
  summary,
  destinationChannels,
  canManage,
}: NavigationDrawerInboxChannelItemProps) => {
  const { t } = useLingui();
  const location = useLocation();
  const inboxRecordRouteObjectNames = useAtomStateValue(
    inboxRecordRouteObjectNamesSelector,
  );
  const instanceId = useId();
  const dropdownId = `ai-chat-channel-actions-${instanceId}`;
  const iconPickerDropdownId = `ai-chat-channel-icon-${instanceId}`;
  const deleteDialogId = `ai-chat-channel-delete-${instanceId}`;
  const ChannelIcon = useAiChatChannelIcon(channel.icon);
  const inboxSelectedChannelView = useAtomStateValue(
    inboxSelectedChannelViewSelector,
  );
  const isInboxShowingDirectMessage = useIsInboxShowingDirectMessage();
  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    dropdownId,
  );
  const { updateInboxChannel } = useUpdateInboxChannel();
  const { deleteInboxChannel } = useDeleteInboxChannel();
  const { openDropdown } = useOpenDropdown();
  const { openDialog } = useDialog();
  const [draftName, setDraftName] = useState<string | null>(null);
  const [deleteDestinationChannelId, setDeleteDestinationChannelId] = useState<
    string | null
  >(null);

  const commitRename = (name: string) => {
    setDraftName(null);

    const trimmedName = name.trim();

    if (isNonEmptyString(trimmedName) && trimmedName !== channel.name) {
      void updateInboxChannel({
        channelId: channel.id,
        input: { name: trimmedName },
      });
    }
  };

  if (isDefined(draftName)) {
    return (
      <NavigationDrawerInput
        Icon={ChannelIcon}
        value={draftName}
        onChange={setDraftName}
        onSubmit={commitRename}
        onCancel={() => setDraftName(null)}
        onClickOutside={(_event, value) => commitRename(value)}
        placeholder={t`Channel name`}
      />
    );
  }

  const destinationChannelName = destinationChannels.find(
    ({ id }) => id === deleteDestinationChannelId,
  )?.name;
  const channelName = channel.name;
  const coloredIcon = <AiChatChannelIcon channel={channel} />;

  const icon = canManage ? (
    <StyledIconPickerTrigger
      onClick={stopPropagation}
      onMouseDown={stopPropagation}
    >
      <IconPicker
        dropdownId={iconPickerDropdownId}
        selectedIconKey={channel.icon ?? undefined}
        onChange={({ iconKey }) =>
          void updateInboxChannel({
            channelId: channel.id,
            input: { icon: iconKey },
          })
        }
        iconColorPicker={{
          selectedColor: parseThemeColor(getAiChatChannelColor(channel)),
          onColorChange: (color) =>
            void updateInboxChannel({
              channelId: channel.id,
              input: { color },
            }),
        }}
        clickableComponent={
          <StyledIconPickerTrigger aria-label={t`Choose icon and color`}>
            {coloredIcon}
          </StyledIconPickerTrigger>
        }
      />
    </StyledIconPickerTrigger>
  ) : (
    coloredIcon
  );

  return (
    <>
      <NavigationDrawerInboxChannelNavigation
        channel={channel}
        summary={summary}
        icon={icon}
        channelView={inboxSelectedChannelView}
        isActive={
          isInboxPath({
            pathname: location.pathname,
            inboxRecordRouteObjectNames: inboxRecordRouteObjectNames,
          }) &&
          !isInboxShowingDirectMessage &&
          inboxSelectedChannelView?.channelId === channel.id
        }
        isRightOptionsDropdownOpen={isDropdownOpen}
        rightOptions={
          canManage ? (
            <NavigationDrawerInboxChannelActionsDropdown
              channel={channel}
              destinationChannels={destinationChannels}
              dropdownId={dropdownId}
              onRename={() => setDraftName(channel.name)}
              onChangeAppearance={() =>
                openDropdown({
                  dropdownComponentInstanceIdFromProps: iconPickerDropdownId,
                })
              }
              onUpdate={(input) =>
                void updateInboxChannel({ channelId: channel.id, input })
              }
              onDelete={(destinationChannelId) => {
                setDeleteDestinationChannelId(destinationChannelId);
                openDialog(deleteDialogId);
              }}
            />
          ) : undefined
        }
      />
      <ConfirmationDialog
        dialogId={deleteDialogId}
        title={t`Delete ${channelName}?`}
        subtitle={
          isDefined(destinationChannelName)
            ? t`Its chats move to ${destinationChannelName}. This cannot be undone.`
            : t`With no other channel to move its chats to, only an empty channel can be deleted. This cannot be undone.`
        }
        onConfirmClick={() =>
          void deleteInboxChannel({
            channelId: channel.id,
            destinationChannelId: deleteDestinationChannelId,
          })
        }
        confirmButtonText={t`Delete channel`}
      />
    </>
  );
};
