import { useState } from 'react';
import { IconInbox, IconSearch, IconSparkles, IconUser } from 'twenty-ui/icon';
import { doNotTranslate } from 'twenty-shared/i18n';
import { Badge } from 'twenty-ui/primitives/data-display';
import { Tabs } from 'twenty-ui/primitives/navigation';

import { useAgentChat } from '../hooks/useAgentChat';
import { useInboxUnreadCount } from '../hooks/useInboxUnreadCount';
import { i18n } from '../shared/i18n';
import { type CurrentWorkspace } from '../types/CurrentWorkspace';
import { type InboxThread } from '../types/InboxThread';
import { type TaskPaneTab } from '../types/TaskPaneTab';
import { getInboxThreadUrl } from '../utils/inbox/getInboxThreadUrl';
import { updateInboxThreadState } from '../utils/inbox/updateInboxThreadState';
import { AssistantTab } from './assistant/AssistantTab';
import { ContactTab } from './contact/ContactTab';
import { InboxTab } from './inbox/InboxTab';
import { SearchTab } from './search/SearchTab';
import { TaskPaneMenu } from './TaskPaneMenu';

type TaskPaneProps = {
  workspace: CurrentWorkspace;
  onSignOut: () => void;
};

export const TaskPane = ({ workspace, onSignOut }: TaskPaneProps) => {
  const [tab, setTab] = useState<TaskPaneTab>('assistant');
  // Lives here because other tabs hand work to the Assistant and must close the history
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const chat = useAgentChat();
  const { unreadCount, refreshUnreadCount } = useInboxUnreadCount();
  // Inside the Inbox the rows already show what is unread, as in Twenty
  const isInboxUnread = unreadCount > 0 && tab !== 'inbox';

  const changeTab = (nextTab: TaskPaneTab) => {
    if (tab === 'inbox') {
      refreshUnreadCount();
    }

    setTab(nextTab);
  };

  const openInboxThread = ({
    id,
    title,
  }: Pick<InboxThread, 'id' | 'title'>) => {
    // The count is refreshed once the thread is marked read, not on leaving the Inbox
    setTab('assistant');
    setIsHistoryOpen(false);
    void chat.openInboxThread({
      threadId: id,
      title,
      url: getInboxThreadUrl({
        frontendUrl: workspace.frontendUrl,
        threadId: id,
      }),
    });
    // As in Twenty, opening an Inbox item marks it read
    updateInboxThreadState({ threadId: id, action: 'READ' })
      .then(refreshUnreadCount)
      .catch((error: unknown) =>
        console.warn(
          doNotTranslate('Could not mark the Inbox conversation as read'),
          error,
        ),
      );
  };

  const askAssistant = (prompt: string) => {
    changeTab('assistant');
    setIsHistoryOpen(false);
    void chat.sendMessage({ text: prompt });
  };

  return (
    <div className="task-pane">
      <Tabs.Root
        value={tab}
        onValueChange={changeTab}
        className="task-pane-tabs"
      >
        <div className="task-pane-tab-row">
          <Tabs.List aria-label={i18n._('Twenty views')}>
            <Tabs.Tab
              value="assistant"
              size="compact"
              startIcon={<IconSparkles />}
            >
              {i18n._('Assistant')}
            </Tabs.Tab>
            <Tabs.Tab value="contact" size="compact" startIcon={<IconUser />}>
              {i18n._('Contact')}
            </Tabs.Tab>
            <Tabs.Tab
              value="inbox"
              size="compact"
              startIcon={<IconInbox />}
              aria-label={
                isInboxUnread
                  ? i18n._('Inbox, {count} unread', { count: unreadCount })
                  : undefined
              }
              badge={
                isInboxUnread && (
                  <Badge size="xs" color="red" aria-hidden="true">
                    {unreadCount}
                  </Badge>
                )
              }
            >
              {i18n._('Inbox')}
            </Tabs.Tab>
            <Tabs.Tab value="search" size="compact" startIcon={<IconSearch />}>
              {i18n._('Search')}
            </Tabs.Tab>
            <Tabs.Indicator />
          </Tabs.List>
          <TaskPaneMenu workspace={workspace} onSignOut={onSignOut} />
        </div>
        <Tabs.Panel value="assistant" className="task-pane-panel" keepMounted>
          <AssistantTab
            chat={chat}
            frontendUrl={workspace.frontendUrl}
            isHistoryOpen={isHistoryOpen}
            onHistoryOpenChange={setIsHistoryOpen}
          />
        </Tabs.Panel>
        <Tabs.Panel value="contact" className="task-pane-panel" keepMounted>
          <ContactTab
            frontendUrl={workspace.frontendUrl}
            isAssistantBusy={chat.status !== 'idle'}
            onAskAssistant={askAssistant}
          />
        </Tabs.Panel>
        <Tabs.Panel value="inbox" className="task-pane-panel">
          <InboxTab
            frontendUrl={workspace.frontendUrl}
            onOpenThread={openInboxThread}
          />
        </Tabs.Panel>
        <Tabs.Panel value="search" className="task-pane-panel" keepMounted>
          <SearchTab frontendUrl={workspace.frontendUrl} />
        </Tabs.Panel>
      </Tabs.Root>
    </div>
  );
};
