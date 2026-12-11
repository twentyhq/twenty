import { isString } from '@sniptt/guards';

import { type EmailDocumentMode } from './email-document-mode';
import { TIPTAP_NODE_TYPES } from './tiptap-node-types';

type EmailDocumentBlocks = {
  content?: ReadonlyArray<{ type?: string; attrs?: Record<string, unknown> }>;
};

export const getEmailDocumentMode = (
  emailDocument: EmailDocumentBlocks,
): EmailDocumentMode => {
  const [onlyBlock, ...otherBlocks] = emailDocument.content ?? [];

  if (
    onlyBlock?.type !== TIPTAP_NODE_TYPES.HTML_DOCUMENT ||
    otherBlocks.length > 0
  ) {
    return { type: 'rich' };
  }

  const html = onlyBlock.attrs?.html;

  if (!isString(html)) {
    return { type: 'rich' };
  }

  return { type: 'html', html };
};
