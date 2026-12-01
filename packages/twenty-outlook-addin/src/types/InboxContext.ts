export type InboxContextMessage = {
  role: 'user' | 'assistant';
  text: string;
};

export type InboxContext = {
  threadId: string;
  title: string | null;
  url: string;
  messages: InboxContextMessage[];
};
