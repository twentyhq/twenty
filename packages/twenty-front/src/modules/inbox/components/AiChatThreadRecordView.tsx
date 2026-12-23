import { Navigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { AiChatNewThreadPageContent } from '@/ai-chat/instance/components/AiChatNewThreadPageContent';
import { AiChatThreadPageContent } from '@/ai-chat/instance/components/AiChatThreadPageContent';
import { InboxThreadPageContent } from '@/inbox/components/InboxThreadPageContent';
import { type CoreObjectShowPageProps } from '@/object-core/types/CoreObjectShowPageProps';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

type AiChatThreadRecordViewProps = CoreObjectShowPageProps;

export const AiChatThreadRecordView = ({
  objectRecordId,
}: AiChatThreadRecordViewProps) => {
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  if (
    isAiChatInboxEnabled &&
    objectRecordId === AI_CHAT_NEW_THREAD_PATH_SEGMENT
  ) {
    return <AiChatNewThreadPageContent isInboxThreadRecordPage />;
  }

  if (isAiChatInboxEnabled) {
    return <InboxThreadPageContent threadId={objectRecordId} />;
  }

  if (isInSidePanel) {
    return <AiChatThreadPageContent threadId={objectRecordId} />;
  }

  return (
    <Navigate
      replace
      to={getAppPath(AppPath.AiChat, { threadId: objectRecordId })}
    />
  );
};
