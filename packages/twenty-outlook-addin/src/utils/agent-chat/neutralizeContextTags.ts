import { INBOX_CONTEXT_TAG } from '../../constants/INBOX_CONTEXT_TAG';
import { OUTLOOK_CONTEXT_TAG } from '../../constants/OUTLOOK_CONTEXT_TAG';

const CONTEXT_TAG_PATTERN = new RegExp(
  `${OUTLOOK_CONTEXT_TAG}|${INBOX_CONTEXT_TAG}`,
  'gi',
);

// Quoted emails and messages are untrusted: they must not be able to close a block and speak as the user
export const neutralizeContextTags = (text: string): string =>
  text.replace(CONTEXT_TAG_PATTERN, (tag) => tag.replaceAll('_', '-'));
