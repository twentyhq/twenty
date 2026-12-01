import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { stripContextBlocks } from '../../utils/agent-chat/stripContextBlocks';

type ChatUserMessageProps = {
  message: ExtendedUIMessage;
};

export const ChatUserMessage = ({ message }: ChatUserMessageProps) => {
  const text = message.parts
    .map((part) => (part.type === 'text' ? part.text : ''))
    .join('');

  return (
    <div className="chat-message chat-message-user">
      {stripContextBlocks(text)}
    </div>
  );
};
