import { isString } from '@sniptt/guards';
import { TIPTAP_NODE_TYPES, isPlainObject } from 'twenty-shared/utils';

import { escapeHtml } from './escapeHtml';
import { renderEmailDocumentHtml } from './renderEmailDocumentHtml';
import { sanitizeEmailHtml } from './sanitizeEmailHtml';

// The email tools take plain text, HTML or a rich-text document as the body
export const getEmailBodyHtml = (body: unknown): string => {
  if (!isPlainObject(body)) {
    return '';
  }

  if (body.type === 'text' && isString(body.text)) {
    return body.text
      .replace(/\r\n?/g, '\n')
      .split(/\n{2,}/)
      .map(
        (paragraph) =>
          `<p>${escapeHtml(paragraph).replaceAll('\n', '<br>')}</p>`,
      )
      .join('');
  }

  if (body.type === 'html' && isString(body.html)) {
    return sanitizeEmailHtml(body.html);
  }

  return body.type === TIPTAP_NODE_TYPES.DOCUMENT
    ? renderEmailDocumentHtml(body)
    : '';
};
