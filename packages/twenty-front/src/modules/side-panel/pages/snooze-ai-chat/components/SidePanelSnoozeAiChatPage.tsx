import { isNonEmptyArray } from 'twenty-shared/utils';

import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { SnoozeInboxThreadOptions } from '@/side-panel/pages/snooze-ai-chat/components/SnoozeInboxThreadOptions';
import { SnoozeInboxThreadsTargetedInContextStore } from '@/side-panel/pages/snooze-ai-chat/components/SnoozeInboxThreadsTargetedInContextStore';
import { useSnoozeAiChatThreads } from '@/side-panel/pages/snooze-ai-chat/hooks/useSnoozeAiChatThreads';
import { snoozeAiChatThreadIdsComponentState } from '@/side-panel/states/snoozeAiChatThreadIdsComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

export const SidePanelSnoozeAiChatPage = () => {
  const snoozeAiChatThreadIds = useAtomComponentStateValue(
    snoozeAiChatThreadIdsComponentState,
  );
  const { snoozeAiChatThreads } = useSnoozeAiChatThreads();
  const { closeSidePanelMenu } = useSidePanelMenu();

  if (!isNonEmptyArray(snoozeAiChatThreadIds)) {
    return <SnoozeInboxThreadsTargetedInContextStore />;
  }

  const handleSnooze = (snoozedUntil: Date) => {
    void closeSidePanelMenu();
    void snoozeAiChatThreads({
      threadIds: snoozeAiChatThreadIds,
      snoozedUntil,
    });
  };

  return <SnoozeInboxThreadOptions onSnooze={handleSnooze} />;
};
