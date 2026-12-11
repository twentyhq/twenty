import { buildEmailDocument } from './build-email-document';
import { type EmailDocument } from './email-document-schema';
import { TIPTAP_NODE_TYPES } from './tiptap-node-types';

export const buildHtmlModeEmailDocument = (html: string): EmailDocument =>
  buildEmailDocument([
    { type: TIPTAP_NODE_TYPES.HTML_DOCUMENT, attrs: { html } },
  ]);
