import { useState } from 'react';
import { IconInbox, IconSearch, IconSparkles, IconUser } from 'twenty-ui/icon';
import { Tabs } from 'twenty-ui/primitives/navigation';

import { useAgentChat } from '../hooks/useAgentChat';
import { i18n } from '../shared/i18n';
import { type CurrentWorkspace } from '../types/CurrentWorkspace';
import { type InboxThread } from '../types/InboxThread';
import { type TaskPaneTab } from '../types/TaskPaneTab';
import { AssistantTab } from './assistant/AssistantTab';
import { ContactTab } from './contact/ContactTab';
import { InboxTab } from './inbox/InboxTab';
import { SearchTab } from './search/SearchTab';
import { TaskPaneHeader } from './TaskPaneHeader';

type TaskPaneProps = {
  workspace: CurrentWorkspace;
  onSignOut: () => void;
};

export const TaskPane = ({ workspace, onSignOut }: TaskPaneProps) => {
  const [tab, setTab] = useState<TaskPaneTab>('assistant');
  // Lives here because other tabs hand work to the Assistant and must close the history
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const chat = useAgentChat();

  const openInboxThread = ({
    id,
    title,
  }: Pick<InboxThread, 'id' | 'title'>) => {
    setTab('assistant');
    setIsHistoryOpen(false);
    void chat.startInboxConversation({
      threadId: id,
      title,
      frontendUrl: workspace.frontendUrl,
    });
  };

  const askAssistant = (prompt: string) => {
    setTab('assistant');
    setIsHistoryOpen(false);
    void chat.sendMessage({ text: prompt });
  };

  return (
    <div className="task-pane">
      <TaskPaneHeader workspace={workspace} onSignOut={onSignOut} />
      <Tabs.Root
        value={tab}
        onValueChange={(value: TaskPaneTab) => setTab(value)}
        className="task-pane-tabs"
      >
        <Tabs.List aria-label={i18n._('Twenty views')}>
          <Tabs.Tab value="assistant" startIcon={<IconSparkles />}>
            {i18n._('Assistant')}
          </Tabs.Tab>
          <Tabs.Tab value="contact" startIcon={<IconUser />}>
            {i18n._('Contact')}
          </Tabs.Tab>
          <Tabs.Tab value="inbox" startIcon={<IconInbox />}>
            {i18n._('Inbox')}
          </Tabs.Tab>
          <Tabs.Tab value="search" startIcon={<IconSearch />}>
            {i18n._('Search')}
          </Tabs.Tab>
          <Tabs.Indicator />
        </Tabs.List>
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
            isAssistantBusy={chat.status !== 'idle'}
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
