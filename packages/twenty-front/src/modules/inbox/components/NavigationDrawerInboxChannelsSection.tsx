import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type ReactNode, useState } from 'react';
import { getLoudestInboxAttentionLevel } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconHash, IconPlus } from 'twenty-ui/icon';

import { INBOX_CHANNELS_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxChannelsNavigationSectionId';
import { NavigationDrawerInboxChannelItem } from '@/inbox/components/NavigationDrawerInboxChannelItem';
import { NavigationDrawerInboxSectionAttentionDot } from '@/inbox/components/NavigationDrawerInboxSectionAttentionDot';
import { useCreateInboxChannel } from '@/inbox/hooks/useCreateInboxChannel';
import { useInboxAttention } from '@/inbox/hooks/useInboxAttention';
import { useNavigateToDefaultInboxView } from '@/inbox/hooks/useNavigateToDefaultInboxView';
import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { aiChatAccessibleChannelsSelector } from '@/ai-chat/threads/states/selectors/aiChatAccessibleChannelsSelector';
import { NavigationMenuSectionSeeMore } from '@/navigation-menu-item/display/sections/components/NavigationMenuSectionSeeMore';
import { StyledNavigationMenuSectionHiddenItems } from '@/navigation-menu-item/display/sections/components/StyledNavigationMenuSectionHiddenItems';
import { getNavigationSectionVisibleItems } from '@/navigation-menu-item/display/utils/getNavigationSectionVisibleItems';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { CollapsibleNavigationDrawerSection } from '@/ui/navigation/navigation-drawer/components/CollapsibleNavigationDrawerSection';
import { NavigationDrawerInput } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerInput';
import { useNavigationSection } from '@/ui/navigation/navigation-drawer/hooks/useNavigationSection';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { PermissionFlagType } from '~/generated-metadata/graphql';

type NavigationDrawerInboxChannelsSectionProps = {
  visibleItemLimit?: number | null;
  headerAction?: ReactNode;
};

export const NavigationDrawerInboxChannelsSection = ({
  visibleItemLimit,
  headerAction,
}: NavigationDrawerInboxChannelsSectionProps) => {
  const { t } = useLingui();
  const aiChatChannels = useAtomStateValue(aiChatChannelsState);
  const aiChatAccessibleChannels = useAtomStateValue(
    aiChatAccessibleChannelsSelector,
  );
  const { channels: channelAttentionCounts, getChannelAttention } =
    useInboxAttention();
  const { openNavigationSection } = useNavigationSection(
    INBOX_CHANNELS_NAVIGATION_SECTION_ID,
  );
  const { createInboxChannel } = useCreateInboxChannel();
  const canManageChannels = useHasPermissionFlag(
    PermissionFlagType.AI_SETTINGS,
  );
  const { navigateToDefaultInboxView } = useNavigateToDefaultInboxView();
  const [newChannelName, setNewChannelName] = useState<string | null>(null);
  const inaccessibleChannels = canManageChannels
    ? (aiChatChannels ?? []).filter(({ isAccessible }) => !isAccessible)
    : [];
  const {
    visibleItems: visibleChannels,
    hiddenItems: hiddenChannels,
    hasHiddenItems,
  } = getNavigationSectionVisibleItems({
    items: [...aiChatAccessibleChannels, ...inaccessibleChannels],
    visibleItemLimit,
  });

  if (!isDefined(aiChatChannels) && !isDefined(headerAction)) {
    return null;
  }

  const renderChannel = (channel: AiChatChannel) => (
    <NavigationDrawerInboxChannelItem
      key={channel.id}
      channel={channel}
      attention={
        channel.isAccessible ? getChannelAttention(channel.id) : undefined
      }
      destinationChannels={aiChatAccessibleChannels.filter(
        ({ id }) => id !== channel.id,
      )}
      canManage={canManageChannels}
    />
  );

  const startChannelCreation = () => {
    openNavigationSection();
    setNewChannelName('');
  };

  const createChannelAndOpenView = async (name: string) => {
    setNewChannelName(null);

    const trimmedChannelName = name.trim();

    if (!isNonEmptyString(trimmedChannelName)) {
      return;
    }

    const createdChannelId = await createInboxChannel(trimmedChannelName);

    if (isDefined(createdChannelId)) {
      await navigateToDefaultInboxView(createdChannelId);
    }
  };

  return (
    <CollapsibleNavigationDrawerSection
      sectionId={INBOX_CHANNELS_NAVIGATION_SECTION_ID}
      label={t`Channels`}
      collapsedLabelAccessory={
        <NavigationDrawerInboxSectionAttentionDot
          attentionLevel={getLoudestInboxAttentionLevel(
            channelAttentionCounts.map(({ level }) => level),
          )}
        />
      }
      alwaysShowRightIcon={
        isDefined(headerAction) || aiChatAccessibleChannels.length === 0
      }
      rightIcon={
        headerAction ??
        (canManageChannels ? (
          <LightIconButton
            emphasis="subtle"
            aria-label={t`New channel`}
            onClick={startChannelCreation}
          >
            <IconPlus />
          </LightIconButton>
        ) : undefined)
      }
    >
      {visibleChannels.map(renderChannel)}
      {hasHiddenItems && (
        <NavigationMenuSectionSeeMore
          sectionId={INBOX_CHANNELS_NAVIGATION_SECTION_ID}
          hiddenItems={
            <StyledNavigationMenuSectionHiddenItems>
              {hiddenChannels.map(renderChannel)}
            </StyledNavigationMenuSectionHiddenItems>
          }
        />
      )}
      {isDefined(newChannelName) && (
        <NavigationDrawerInput
          Icon={IconHash}
          value={newChannelName}
          onChange={setNewChannelName}
          onSubmit={(name) => void createChannelAndOpenView(name)}
          onCancel={() => setNewChannelName(null)}
          onClickOutside={(_event, name) => void createChannelAndOpenView(name)}
          placeholder={t`Channel name`}
        />
      )}
    </CollapsibleNavigationDrawerSection>
  );
};
