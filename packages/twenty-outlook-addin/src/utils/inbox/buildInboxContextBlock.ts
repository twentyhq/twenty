import { doNotTranslate } from 'twenty-shared/i18n';

import { INBOX_CONTEXT_INSTRUCTIONS } from '../../constants/INBOX_CONTEXT_INSTRUCTIONS';
import { INBOX_CONTEXT_TAG } from '../../constants/INBOX_CONTEXT_TAG';
import { type InboxContext } from '../../types/InboxContext';
import { neutralizeContextTags } from '../agent-chat/neutralizeContextTags';

const SPEAKER_LABELS = doNotTranslate({
  user: 'Person',
  assistant: 'Assistant',
});

// Record mentions stay as [[record:…]] tokens so the agent knows which person or company is meant
export const buildInboxContextBlock = (context: InboxContext): string => {
  const excerptLines = doNotTranslate([
    `Conversation: ${context.title ?? '(untitled)'}`,
    `Link: ${context.url}`,
    'Latest messages:',
    ...context.messages.map(
      ({ role, text }) => `${SPEAKER_LABELS[role]}: ${text}`,
    ),
  ]).map(neutralizeContextTags);

  return [
    `<${INBOX_CONTEXT_TAG}>`,
    ...INBOX_CONTEXT_INSTRUCTIONS,
    '',
    ...excerptLines,
    `</${INBOX_CONTEXT_TAG}>`,
  ].join('\n');
};
