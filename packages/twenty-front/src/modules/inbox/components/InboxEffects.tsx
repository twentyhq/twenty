import { isImpersonatingState } from '@/auth/states/isImpersonatingState';
import { InboxAppBadgeEffect } from '@/inbox/components/InboxAppBadgeEffect';
import { InboxChannelSyncEffect } from '@/inbox/components/InboxChannelSyncEffect';
import { InboxThreadSyncEffect } from '@/inbox/components/InboxThreadSyncEffect';
import { useInboxThreadSyncStatus } from '@/inbox/hooks/useInboxThreadSyncStatus';
import { useIsInboxWebPushEnabled } from '@/inbox/hooks/useIsInboxWebPushEnabled';
import { isMetadataStoreEntityUpToDateFamilySelector } from '@/metadata-store/states/isMetadataStoreEntityUpToDateFamilySelector';
import { useActiveNavigationDrawerTab } from '@/navigation/hooks/useActiveNavigationDrawerTab';
import { useHasNavigationMenuDirectMessagesSection } from '@/navigation-menu-item/display/hooks/useHasNavigationMenuDirectMessagesSection';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { OnlineWorkspaceMemberIdsEffect } from '@/tab-presence/components/OnlineWorkspaceMemberIdsEffect';
import { TabPresenceEffect } from '@/tab-presence/components/TabPresenceEffect';
import { NAVIGATION_DRAWER_TABS } from '@/ui/navigation/states/navigationDrawerTabs';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { WebPushSubscriptionEffect } from '@/web-push/components/WebPushSubscriptionEffect';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import {
  FeatureFlagKey,
  PermissionFlagType,
} from '~/generated-metadata/graphql';

export const InboxEffects = () => {
  const isInboxWebPushEnabled = useIsInboxWebPushEnabled();
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const hasAiPermission = useHasPermissionFlag(PermissionFlagType.AI);
  const isImpersonating = useAtomStateValue(isImpersonatingState);
  const isInboxTabActive =
    useActiveNavigationDrawerTab() === NAVIGATION_DRAWER_TABS.AI_CHAT_HISTORY;
  const hasDirectMessagesSection = useHasNavigationMenuDirectMessagesSection();

  const { canLoadChatThreads } = useInboxThreadSyncStatus();
  const areFieldMetadataItemsLoaded = useAtomFamilySelectorValue(
    isMetadataStoreEntityUpToDateFamilySelector,
    'fieldMetadataItems',
  );

  const isInboxAvailable = isAiChatInboxEnabled && hasAiPermission;

  return (
    <>
      {areFieldMetadataItemsLoaded && canLoadChatThreads && (
        <InboxThreadSyncEffect />
      )}
      <InboxChannelSyncEffect />
      {isInboxAvailable && !isImpersonating && <TabPresenceEffect />}
      {isInboxAvailable && (isInboxTabActive || hasDirectMessagesSection) && (
        <OnlineWorkspaceMemberIdsEffect />
      )}
      {isInboxWebPushEnabled && (
        <>
          <WebPushSubscriptionEffect />
          <InboxAppBadgeEffect />
        </>
      )}
    </>
  );
};
