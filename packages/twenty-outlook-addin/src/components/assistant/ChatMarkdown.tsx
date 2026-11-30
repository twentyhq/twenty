import ReactMarkdown from 'react-markdown';

type ChatMarkdownProps = {
  text: string;
};

export const ChatMarkdown = ({ text }: ChatMarkdownProps) => (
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
      {text}
    </ReactMarkdown>
  </div>
);
