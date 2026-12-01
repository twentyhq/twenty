import { isNonEmptyString } from '@sniptt/guards';

import { getEmailBodyHtml } from './getEmailBodyHtml';

const LINE_BLOCK_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'li', 'blockquote']);

const readText = (node: Node): string => {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? '';
  }

  if (!(node instanceof Element)) {
    return '';
  }

  const tag = node.tagName.toLowerCase();

  if (tag === 'br') {
    return '\n';
  }

  const text = Array.from(node.childNodes).map(readText).join('');

  if (tag === 'li') {
    return `• ${text.trim()}\n`;
  }

  return LINE_BLOCK_TAGS.has(tag) ? `${text}\n\n` : text;
};

// The approval card shows the email as the person will read it, not its stored document
export const getEmailBodyText = (body: unknown): string | null => {
  const html = getEmailBodyHtml(body);

  if (!isNonEmptyString(html)) {
    return null;
  }

  const text = Array.from(
    new DOMParser().parseFromString(html, 'text/html').body.childNodes,
  )
    .map(readText)
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return isNonEmptyString(text) ? text : null;
};
