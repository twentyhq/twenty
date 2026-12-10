import { isString } from '@sniptt/guards';

import { TIPTAP_NODE_TYPES } from './tiptap-node-types';

export type EmailDocumentMode =
  | { type: 'rich' }
  | { type: 'html'; html: string };

type EmailDocumentBlocks = {
  content?: ReadonlyArray<{ type?: string; attrs?: Record<string, unknown> }>;
};

export const getEmailDocumentMode = (
  emailDocument: EmailDocumentBlocks,
): EmailDocumentMode => {
  const [onlyBlock, ...otherBlocks] = emailDocument.content ?? [];
  const html = onlyBlock?.attrs?.html;

  return onlyBlock?.type === TIPTAP_NODE_TYPES.HTML_DOCUMENT &&
    otherBlocks.length === 0 &&
    isString(html)
    ? { type: 'html', html }
    : { type: 'rich' };
};
