import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { stripOutlookContextBlock } from '../../utils/email/stripOutlookContextBlock';

type ChatUserMessageProps = {
  message: ExtendedUIMessage;
};

export const ChatUserMessage = ({ message }: ChatUserMessageProps) => {
  const text = message.parts
    .map((part) => (part.type === 'text' ? part.text : ''))
    .join('');

  return (
    <div className="chat-message chat-message-user">
      {stripOutlookContextBlock(text)}
    </div>
  );
};
