import { INBOX_CONTEXT_INSTRUCTIONS } from '../../constants/INBOX_CONTEXT_INSTRUCTIONS';
import { INBOX_CONTEXT_TAG } from '../../constants/INBOX_CONTEXT_TAG';
import { OUTLOOK_CONTEXT_INSTRUCTIONS } from '../../constants/OUTLOOK_CONTEXT_INSTRUCTIONS';
import { OUTLOOK_CONTEXT_TAG } from '../../constants/OUTLOOK_CONTEXT_TAG';

const escapeForPattern = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createBlockPattern = ({
  tag,
  firstInstruction,
}: {
  tag: string;
  firstInstruction: string;
}) =>
  new RegExp(
    `^<${tag}>\\n${escapeForPattern(firstInstruction)}\\n[\\s\\S]*?</${tag}>\\s*`,
  );

// Only a block that opens with the add-in's own instructions is hidden, so a person typing a tag still sees it
const CONTEXT_BLOCK_PATTERNS = [
  createBlockPattern({
    tag: OUTLOOK_CONTEXT_TAG,
    firstInstruction: OUTLOOK_CONTEXT_INSTRUCTIONS[0],
  }),
  createBlockPattern({
    tag: INBOX_CONTEXT_TAG,
    firstInstruction: INBOX_CONTEXT_INSTRUCTIONS[0],
  }),
];

export const stripContextBlocks = (text: string): string =>
  CONTEXT_BLOCK_PATTERNS.reduce(
    (strippedText, pattern) => strippedText.replace(pattern, ''),
    text,
  );
