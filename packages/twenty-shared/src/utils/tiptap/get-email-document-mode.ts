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
  const html = onlyBlock?.attrs?.html;

  return onlyBlock?.type === TIPTAP_NODE_TYPES.HTML_DOCUMENT &&
    otherBlocks.length === 0 &&
    isString(html)
    ? { type: 'html', html }
    : { type: 'rich' };
};
