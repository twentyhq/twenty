import { OUTLOOK_CONTEXT_TAG } from '../../constants/OUTLOOK_CONTEXT_TAG';

const CONTEXT_BLOCK_PATTERN = new RegExp(
  `^<${OUTLOOK_CONTEXT_TAG}>[\\s\\S]*?</${OUTLOOK_CONTEXT_TAG}>\\s*`,
);

export const stripOutlookContextBlock = (text: string): string =>
  text.replace(CONTEXT_BLOCK_PATTERN, '');
