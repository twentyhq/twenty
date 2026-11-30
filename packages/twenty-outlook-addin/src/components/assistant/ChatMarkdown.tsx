import ReactMarkdown from 'react-markdown';

import { replaceChatReferences } from '../../utils/agent-chat/replaceChatReferences';

type ChatMarkdownProps = {
  text: string;
  frontendUrl: string;
};

export const ChatMarkdown = ({ text, frontendUrl }: ChatMarkdownProps) => (
  <div className="chat-markdown">
    <ReactMarkdown
      components={{
        a: ({ href, children }) => (
          <a href={href} target="_blank" rel="noreferrer">
            {children}
          </a>
        ),
      }}
    >
      {replaceChatReferences({ text, frontendUrl })}
    </ReactMarkdown>
  </div>
);
