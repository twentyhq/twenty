import { useStore } from 'jotai';
import { useContext } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { AiChatCloseButton } from '@/ai-chat/components/AiChatCloseButton';
import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { AiChatNewThreadPageContent } from '@/ai-chat/instance/components/AiChatNewThreadPageContent';
import { AiChatThreadPageContent } from '@/ai-chat/instance/components/AiChatThreadPageContent';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { InboxThreadPageContent } from '@/inbox/components/InboxThreadPageContent';
import { type CoreObjectShowPageProps } from '@/object-core/types/CoreObjectShowPageProps';
import { getRecordShowPagePath } from '@/object-record/record-index/utils/getRecordShowPagePath';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

type AiChatThreadRecordViewProps = CoreObjectShowPageProps;

export const AiChatThreadRecordView = ({
  objectRecordId,
}: AiChatThreadRecordViewProps) => {
  const store = useStore();
  const pane = useContext(PaneContext);
  const navigate = useNavigate();
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  if (
    isAiChatInboxEnabled &&
    objectRecordId === AI_CHAT_NEW_THREAD_PATH_SEGMENT
  ) {
    const isFullPage = !isInSidePanel && pane?.panePosition !== 'second';

    const openSavedThread = (recordId: string) => {
      if (recordId === store.get(newAiChatThreadIdState.atom)) {
        return;
      }

      const to = getRecordShowPagePath({
        objectNameSingular: StandardObjectNameSingular.InboxThread,
        recordId,
      });

      if (isDefined(pane)) {
        pane.openInSamePane({ to, options: { replace: true } });
        return;
      }

      navigate(to, { replace: true });
    };

    return (
      <AiChatNewThreadPageContent
        headerActions={isFullPage && <AiChatCloseButton />}
        onThreadChange={openSavedThread}
      />
    );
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
