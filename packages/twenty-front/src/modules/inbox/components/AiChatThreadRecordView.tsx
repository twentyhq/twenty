import { Navigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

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

  if (isAiChatInboxEnabled) {
    return (
      <InboxThreadPageContent
        threadId={objectRecordId}
        headerTitleMode="breadcrumb"
      />
    );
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
