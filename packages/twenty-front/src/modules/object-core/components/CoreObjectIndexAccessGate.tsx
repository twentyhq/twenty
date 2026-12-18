import { type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { useCanSyncInbox } from '@/inbox/hooks/useCanSyncInbox';
import { RecordIndexSkeletonLoader } from '@/object-record/record-index/components/RecordIndexSkeletonLoader';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useViewPickerVisibleViews } from '@/views/view-picker/hooks/useViewPickerVisibleViews';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

const InboxViewAccessGate = ({ children }: { children: ReactNode }) => {
  const isInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const canSyncInbox = useCanSyncInbox();
  const aiChatChannels = useAtomStateValue(aiChatChannelsState);
  const { currentView, visibleViews } = useViewPickerVisibleViews();
  const [searchParams] = useSearchParams();
  const requestedViewId = searchParams.get('viewId') ?? currentView?.id;

  if (!isInboxEnabled || !canSyncInbox) {
    return <WorkspaceRouteUnavailable />;
  }

  if (visibleViews.some((view) => view.id === requestedViewId)) {
    return children;
  }

  return isDefined(aiChatChannels) ? (
    <WorkspaceRouteUnavailable />
  ) : (
    <RecordIndexSkeletonLoader />
  );
};

type CoreObjectIndexAccessGateProps = {
  objectNameSingular: string;
  children: ReactNode;
};

export const CoreObjectIndexAccessGate = ({
  objectNameSingular,
  children,
}: CoreObjectIndexAccessGateProps) => {
  if (objectNameSingular === StandardObjectNameSingular.InboxThread) {
    return <InboxViewAccessGate>{children}</InboxViewAccessGate>;
  }

  return children;
};
