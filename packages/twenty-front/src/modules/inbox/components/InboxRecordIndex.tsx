import { useLingui } from '@lingui/react/macro';
import { Navigate, useSearchParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { IconInbox, IconPlus } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

import { useSwitchToNewAiChat } from '@/ai-chat/composer/hooks/useSwitchToNewAiChat';
import { AiChatChannelIcon } from '@/ai-chat/threads/components/AiChatChannelIcon';
import { aiChatChannelFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatChannelFamilySelector';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useCanSyncInbox } from '@/inbox/hooks/useCanSyncInbox';
import { inboxViewScopeFamilySelector } from '@/inbox/states/selectors/inboxViewScopeFamilySelector';
import { RecordIndexContainerGater } from '@/object-record/record-index/components/RecordIndexContainerGater';
import { RecordIndexPageHeader } from '@/object-record/record-index/components/RecordIndexPageHeader';
import { RecordIndexSkeletonLoader } from '@/object-record/record-index/components/RecordIndexSkeletonLoader';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const InboxRecordIndex = () => {
  const { t } = useLingui();
  const { switchToNewAiChat } = useSwitchToNewAiChat({
    shouldOpenInFullPage: true,
  });
  const [searchParams] = useSearchParams();
  const viewId = searchParams.get('viewId');
  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
  );
  const canSyncInbox = useCanSyncInbox();
  const isInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const scope = useAtomFamilySelectorValue(inboxViewScopeFamilySelector, {
    viewId,
  });
  const channel = useAtomFamilySelectorValue(
    aiChatChannelFamilySelector,
    scope?.channelId,
  );

  if (!isInboxEnabled || !canSyncInbox || !isDefined(scope)) {
    return <WorkspaceRouteUnavailable />;
  }

  if (!isDefined(viewId)) {
    const params = new URLSearchParams(searchParams);
    params.set('viewId', scope.currentView.id);

    return <Navigate replace to={{ search: params.toString() }} />;
  }

  if (
    viewId !== contextStoreCurrentViewId ||
    (isDefined(scope.channelId) && !isDefined(channel))
  ) {
    return <RecordIndexSkeletonLoader />;
  }

  return (
    <RecordIndexContainerGater
      key={viewId}
      shouldShowViewPickerCounts
      header={
        <RecordIndexPageHeader
          title={channel?.name ?? t`Inbox`}
          icon={
            isDefined(channel) ? (
              <AiChatChannelIcon channel={channel} />
            ) : (
              <IconInbox />
            )
          }
          primaryAction={
            <Button
              size="sm"
              variant="solid"
              color="accent"
              startIcon={<IconPlus />}
              onClick={() => switchToNewAiChat({ inboxChannelId: channel?.id })}
            >
              {t`New chat`}
            </Button>
          }
        />
      }
      scopeFilter={
        isDefined(scope.channelId)
          ? { channelId: { in: [scope.channelId] } }
          : undefined
      }
    />
  );
};
