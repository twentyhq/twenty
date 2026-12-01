import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { IconChevronLeft } from 'twenty-ui/icon';
import { useIsMobile } from 'twenty-ui/utilities';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { AiChatNewThreadPageContent } from '@/ai-chat/instance/components/AiChatNewThreadPageContent';
import { InboxThreadPageContent } from '@/inbox/components/InboxThreadPageContent';
import { useNavigateToInboxThread } from '@/inbox/hooks/useNavigateToInboxThread';
import { SplitViewOtherPaneToggle } from '@/object-record/record-split-view/components/SplitViewOtherPaneToggle';
import { SplitViewPaneCloseButton } from '@/object-record/record-split-view/components/SplitViewPaneCloseButton';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';

type InboxThreadRecordPageProps = {
  threadId: string;
};

export const InboxThreadRecordPage = ({
  threadId,
}: InboxThreadRecordPageProps) => {
  const { t } = useLingui();
  const isMobile = useIsMobile();
  const splitViewPane = useContext(SplitViewPaneContext);
  const { navigateToInboxThread } = useNavigateToInboxThread();

  const isInSplitView = isDefined(splitViewPane);

  const backToInboxButton =
    isMobile && !isInSplitView ? (
      <IconButton
        size="sm"
        variant="outline"
        onClick={() => navigateToInboxThread({ threadId: null })}
        aria-label={t`Back to inbox`}
      >
        <IconChevronLeft />
      </IconButton>
    ) : undefined;

  if (threadId === AI_CHAT_NEW_THREAD_PATH_SEGMENT) {
    return (
      <AiChatNewThreadPageContent
        headerIcon={<SplitViewOtherPaneToggle />}
        headerActions={
          isInSplitView ? (
            <>
              <SplitViewPaneCloseButton />
              <SidePanelToggleButton />
            </>
          ) : (
            backToInboxButton
          )
        }
      />
    );
  }

  return (
    <InboxThreadPageContent
      threadId={threadId}
      headerActions={backToInboxButton}
    />
  );
};
