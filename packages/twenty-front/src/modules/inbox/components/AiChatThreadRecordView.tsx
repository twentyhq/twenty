import { Navigate, useParams } from 'react-router-dom';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { getAiChatPageRoute } from '@/ai-chat/utils/getAiChatPageRoute';
import { AiChatThreadPageContent } from '@/ai-chat/instance/components/AiChatThreadPageContent';
import { shouldUseInboxRecordRoutesSelector } from '@/ai-chat/states/selectors/shouldUseInboxRecordRoutesSelector';
import { InboxRecordRouteRedirect } from '@/inbox/components/InboxRecordRouteRedirect';
import { InboxThreadPageContent } from '@/inbox/components/InboxThreadPageContent';
import { InboxThreadRecordPage } from '@/inbox/components/InboxThreadRecordPage';
import { type CoreObjectShowPageProps } from '@/object-core/types/CoreObjectShowPageProps';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

type AiChatThreadRecordViewProps = CoreObjectShowPageProps;

export const AiChatThreadRecordView = ({
  objectRecordId,
}: AiChatThreadRecordViewProps) => {
  const { objectNameSingular } = useParams();
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const shouldUseInboxRecordRoutes = useAtomStateValue(
    shouldUseInboxRecordRoutesSelector,
  );

  if (isInSidePanel) {
    return isAiChatInboxEnabled ? (
      <InboxThreadPageContent threadId={objectRecordId} />
    ) : (
      <AiChatThreadPageContent threadId={objectRecordId} />
    );
  }

  if (shouldUseInboxRecordRoutes) {
    return objectNameSingular === StandardObjectNameSingular.AgentChatThread ? (
      <InboxThreadRecordPage threadId={objectRecordId} />
    ) : (
      <InboxRecordRouteRedirect threadId={objectRecordId} />
    );
  }

  const aiChatPageRoute = getAiChatPageRoute({
    isInbox: isAiChatInboxEnabled,
    threadId: objectRecordId,
  });

  return (
    <Navigate
      replace
      to={getAppPath(aiChatPageRoute.appPath, {
        threadId: aiChatPageRoute.threadId,
      })}
    />
  );
};
