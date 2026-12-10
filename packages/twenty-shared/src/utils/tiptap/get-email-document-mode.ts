import { isString } from '@sniptt/guards';

import { type EmailDocument } from './email-document-schema';
import { TIPTAP_NODE_TYPES } from './tiptap-node-types';

export type EmailDocumentMode =
  | { type: 'rich' }
  | { type: 'html'; html: string };

export const getEmailDocumentMode = (
  emailDocument: Pick<EmailDocument, 'content'>,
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
