import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import { escapeHtml } from './escapeHtml';
import { isSafeLinkUrl } from './isSafeLinkUrl';

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'code',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'blockquote',
  'a',
]);

const DROPPED_TAGS = new Set(['script', 'style', 'img', 'iframe', 'object']);

const renderElement = (element: Element): string => {
  const tag = element.tagName.toLowerCase();

  if (DROPPED_TAGS.has(tag)) {
    return '';
  }

  const children = Array.from(element.childNodes).map(renderChild).join('');

  if (!ALLOWED_TAGS.has(tag)) {
    return children;
  }

  if (tag === 'br') {
    return '<br>';
  }

  if (tag === 'a') {
    const href = element.getAttribute('href');

    return isDefined(href) && isSafeLinkUrl(href)
      ? doNotTranslate(`<a href="${escapeHtml(href)}">${children}</a>`)
      : children;
  }

  return `<${tag}>${children}</${tag}>`;
};

const renderChild = (node: Node): string => {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeHtml(node.textContent ?? '');
  }

  return node instanceof Element ? renderElement(node) : '';
};

// Agent-written HTML is rebuilt from a short list of formatting tags, without attributes, scripts or images
export const sanitizeEmailHtml = (html: string): string =>
  Array.from(new DOMParser().parseFromString(html, 'text/html').body.childNodes)
    .map(renderChild)
    .join('');
