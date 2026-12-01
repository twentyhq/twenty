import { isNonEmptyString, isString } from '@sniptt/guards';
import {
  TIPTAP_MARK_TYPES,
  TIPTAP_NODE_TYPES,
  isDefined,
  isPlainObject,
} from 'twenty-shared/utils';

import { doNotTranslate } from 'twenty-shared/i18n';

import { escapeHtml } from './escapeHtml';
import { isSafeLinkUrl } from './isSafeLinkUrl';
import { sanitizeEmailHtml } from './sanitizeEmailHtml';

type DocumentNode = Record<string, unknown>;

const MARK_TAGS: Record<string, string> = {
  [TIPTAP_MARK_TYPES.BOLD]: 'strong',
  [TIPTAP_MARK_TYPES.ITALIC]: 'em',
  [TIPTAP_MARK_TYPES.UNDERLINE]: 'u',
  [TIPTAP_MARK_TYPES.STRIKE]: 's',
  [TIPTAP_MARK_TYPES.CODE]: 'code',
};

const BLOCK_TAGS: Record<string, string> = {
  [TIPTAP_NODE_TYPES.PARAGRAPH]: 'p',
  [TIPTAP_NODE_TYPES.BULLET_LIST]: 'ul',
  [TIPTAP_NODE_TYPES.ORDERED_LIST]: 'ol',
  [TIPTAP_NODE_TYPES.LIST_ITEM]: 'li',
  [TIPTAP_NODE_TYPES.BLOCKQUOTE]: 'blockquote',
};

const getChildren = (node: DocumentNode): DocumentNode[] =>
  Array.isArray(node.content) ? node.content.filter(isPlainObject) : [];

const applyMark = ({ html, mark }: { html: string; mark: unknown }) => {
  if (!isPlainObject(mark) || !isString(mark.type)) {
    return html;
  }

  if (mark.type === TIPTAP_MARK_TYPES.LINK) {
    const href = isPlainObject(mark.attrs) ? mark.attrs.href : undefined;

    return isString(href) && isSafeLinkUrl(href)
      ? doNotTranslate(`<a href="${escapeHtml(href)}">${html}</a>`)
      : html;
  }

  const tag = MARK_TAGS[mark.type];

  return isDefined(tag) ? `<${tag}>${html}</${tag}>` : html;
};

const renderText = (node: DocumentNode) =>
  (Array.isArray(node.marks) ? node.marks : []).reduce<string>(
    (html, mark) => applyMark({ html, mark }),
    escapeHtml(isString(node.text) ? node.text : ''),
  );

const renderNode = (node: DocumentNode): string => {
  const children = getChildren(node).map(renderNode).join('');

  switch (node.type) {
    case TIPTAP_NODE_TYPES.TEXT:
      return renderText(node);
    case TIPTAP_NODE_TYPES.HARD_BREAK:
      return '<br>';
    case TIPTAP_NODE_TYPES.HEADING: {
      const level = isPlainObject(node.attrs) ? node.attrs.level : undefined;
      const tag = level === 1 || level === 2 || level === 3 ? `h${level}` : 'p';

      return `<${tag}>${children}</${tag}>`;
    }
    case TIPTAP_NODE_TYPES.HTML:
    case TIPTAP_NODE_TYPES.HTML_DOCUMENT: {
      const html = isPlainObject(node.attrs) ? node.attrs.html : undefined;

      return isNonEmptyString(html) ? sanitizeEmailHtml(html) : '';
    }
    // Remote images would load while the person reviews the draft, so they are left out
    case TIPTAP_NODE_TYPES.IMAGE:
      return '';
    case TIPTAP_NODE_TYPES.VARIABLE_TAG: {
      const variable = isPlainObject(node.attrs) ? node.attrs.variable : null;

      return isString(variable) ? escapeHtml(variable) : '';
    }
    default: {
      const tag = isString(node.type) ? BLOCK_TAGS[node.type] : undefined;

      return isDefined(tag)
        ? `<${tag}>${children || '<br>'}</${tag}>`
        : children;
    }
  }
};

export const renderEmailDocumentHtml = (document: DocumentNode): string =>
  renderNode(document);
