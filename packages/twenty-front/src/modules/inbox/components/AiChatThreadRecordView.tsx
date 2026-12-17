import { Navigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';

import { AiChatCloseButton } from '@/ai-chat/components/AiChatCloseButton';
import { AiChatThreadPageContent } from '@/ai-chat/instance/components/AiChatThreadPageContent';
import { InboxThreadPageContent } from '@/inbox/components/InboxThreadPageContent';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

type AiChatThreadRecordViewProps = {
  objectRecordId: string;
};

export const AiChatThreadRecordView = ({
  objectRecordId,
}: AiChatThreadRecordViewProps) => {
  const isMobile = useIsMobile();
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  if (isAiChatInboxEnabled) {
    return (
      <InboxThreadPageContent
        threadId={objectRecordId}
        headerActions={isMobile && <AiChatCloseButton />}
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
