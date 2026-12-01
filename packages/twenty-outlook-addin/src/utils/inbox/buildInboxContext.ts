import { isNonEmptyString } from '@sniptt/guards';
import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { INBOX_CONTEXT_LIMITS } from '../../constants/INBOX_CONTEXT_LIMITS';
import { type InboxContext } from '../../types/InboxContext';
import { stripContextBlocks } from '../agent-chat/stripContextBlocks';
import { getInboxThreadUrl } from './getInboxThreadUrl';

const truncate = (text: string) =>
  text.length > INBOX_CONTEXT_LIMITS.messageMaxLength
    ? `${text.slice(0, INBOX_CONTEXT_LIMITS.messageMaxLength)}…`
    : text;

// Only the latest written exchanges travel; tool steps and approval cards stay in the original thread
export const buildInboxContext = ({
  threadId,
  title,
  frontendUrl,
  messages,
}: {
  threadId: string;
  title: string | null;
  frontendUrl: string;
  messages: ExtendedUIMessage[];
}): InboxContext => ({
  threadId,
  title,
  url: getInboxThreadUrl({ frontendUrl, threadId }),
  messages: messages
    .filter(({ role }) => role === 'user' || role === 'assistant')
    .map((message) => ({
      role:
        message.role === 'user' ? ('user' as const) : ('assistant' as const),
      text: stripContextBlocks(
        message.parts
          .map((part) => (part.type === 'text' ? part.text : ''))
          .join(''),
      ).trim(),
    }))
    .filter(({ text }) => isNonEmptyString(text))
    .slice(-INBOX_CONTEXT_LIMITS.messageCount)
    .map((message) => ({ ...message, text: truncate(message.text) })),
});
