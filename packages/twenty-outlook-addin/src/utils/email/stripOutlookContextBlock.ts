import { OUTLOOK_CONTEXT_INSTRUCTIONS } from '../../constants/OUTLOOK_CONTEXT_INSTRUCTIONS';
import { OUTLOOK_CONTEXT_TAG } from '../../constants/OUTLOOK_CONTEXT_TAG';

const escapeForPattern = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Only a block that opens with the add-in's own instructions is hidden, so a person typing the tag still sees it
const CONTEXT_BLOCK_PATTERN = new RegExp(
  `^<${OUTLOOK_CONTEXT_TAG}>\\n${escapeForPattern(OUTLOOK_CONTEXT_INSTRUCTIONS[0])}\\n[\\s\\S]*?</${OUTLOOK_CONTEXT_TAG}>\\s*`,
);

export const stripOutlookContextBlock = (text: string): string =>
  text.replace(CONTEXT_BLOCK_PATTERN, '');
