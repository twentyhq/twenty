import { useLingui } from '@lingui/react/macro';
import { LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import {
  IconDotsVertical,
  IconEdit,
  IconColorSwatch,
  IconShare,
  IconTrash,
} from 'twenty-ui/icon';

import { useOpenShareItemSidePanel } from '@/side-panel/hooks/useOpenShareItemSidePanel';
import { SidePanelPages } from 'twenty-shared/types';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';

type NavigationDrawerInboxChannelActionsDropdownProps = {
  channel: AiChatChannel;
  destinationChannels: AiChatChannel[];
  dropdownId: string;
  onRename: () => void;
  onChangeAppearance: () => void;
  onDelete: (destinationChannelId: string | null) => void;
};

export const NavigationDrawerInboxChannelActionsDropdown = ({
  channel,
  destinationChannels,
  dropdownId,
  onRename,
  onChangeAppearance,
  onDelete,
}: NavigationDrawerInboxChannelActionsDropdownProps) => {
  const { t } = useLingui();
  const { openShareItemSidePanel } = useOpenShareItemSidePanel(
    SidePanelPages.ShareInboxChannel,
  );
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();

  return (
    <DropdownRoot type="menu" dropdownId={dropdownId}>
      <Dropdown.Trigger
        render={
          <LightIconButton emphasis="subtle" aria-label={t`Channel options`}>
            <IconDotsVertical />
          </LightIconButton>
        }
      />
      <DropdownContent side="right" align="start">
        <Dropdown.Section>
          <Dropdown.ActionItem startIcon={<IconEdit />} onClick={onRename}>
            {t`Rename`}
          </Dropdown.ActionItem>
          <Dropdown.ActionItem
            startIcon={<IconColorSwatch />}
            onClick={onChangeAppearance}
          >
            {t`Icon and color`}
          </Dropdown.ActionItem>
          <Dropdown.ActionItem
            startIcon={<IconShare />}
            onClick={() => openShareItemSidePanel(channel.id)}
          >
            {t`Share`}
          </Dropdown.ActionItem>
          {getIsMetadataItemCustom(channel) &&
            (destinationChannels.length === 0 ? (
              <Dropdown.ActionItem
                color="danger"
                startIcon={<IconTrash />}
                onClick={() => onDelete(null)}
              >
                {t`Delete channel`}
              </Dropdown.ActionItem>
            ) : (
              <Dropdown.Submenu>
                <Dropdown.SubmenuTrigger
                  color="danger"
                  startIcon={<IconTrash />}
                >
                  {t`Delete channel`}
                </Dropdown.SubmenuTrigger>
                <Dropdown.Content aria-label={t`Move its chats to`}>
                  <Dropdown.Section label={t`Move its chats to`}>
                    {destinationChannels.map((destinationChannel) => (
                      <Dropdown.ActionItem
                        key={destinationChannel.id}
                        onClick={() => onDelete(destinationChannel.id)}
                      >
                        {destinationChannel.name}
                      </Dropdown.ActionItem>
                    ))}
                  </Dropdown.Section>
                </Dropdown.Content>
              </Dropdown.Submenu>
            ))}
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
  );
};
