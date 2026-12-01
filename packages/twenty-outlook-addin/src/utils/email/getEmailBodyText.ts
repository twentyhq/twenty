import { isNonEmptyString, isString } from '@sniptt/guards';
import {
  TIPTAP_NODE_TYPES,
  isDefined,
  isPlainObject,
} from 'twenty-shared/utils';

import { getEmailBodyHtml } from './getEmailBodyHtml';

const LINE_BLOCK_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'blockquote']);
const LIST_TAGS = new Set(['ul', 'ol']);
const LIST_INDENT = '  ';

const isEmailBody = (body: unknown) =>
  isPlainObject(body) &&
  ((body.type === 'text' && isString(body.text)) ||
    (body.type === 'html' && isString(body.html)) ||
    body.type === TIPTAP_NODE_TYPES.DOCUMENT);

const readListItem = ({
  item,
  marker,
  depth,
}: {
  item: Element;
  marker: string;
  depth: number;
}): string => {
  const ownText = Array.from(item.childNodes)
    .filter(
      (child) =>
        !(child instanceof Element) ||
        !LIST_TAGS.has(child.tagName.toLowerCase()),
    )
    .map((child) => readText({ node: child, depth }))
    .join('')
    .trim();
  const nestedLists = Array.from(item.children)
    .filter((child) => LIST_TAGS.has(child.tagName.toLowerCase()))
    .map((nestedList) => readListItems({ list: nestedList, depth: depth + 1 }))
    .join('');

  return `${LIST_INDENT.repeat(depth)}${marker} ${ownText}\n${nestedLists}`;
};

// Every child of a list is read, so text or lists placed outside an item still show
const readListItems = ({
  list,
  depth,
}: {
  list: Element;
  depth: number;
}): string => {
  const isOrdered = list.tagName.toLowerCase() === 'ol';
  let itemNumber = 0;

  return Array.from(list.childNodes)
    .map((child) => {
      if (!(child instanceof Element)) {
        const text = (child.textContent ?? '').trim();

        return isNonEmptyString(text)
          ? `${LIST_INDENT.repeat(depth)}${text}\n`
          : '';
      }

      const tag = child.tagName.toLowerCase();

      if (tag === 'li') {
        itemNumber += 1;

        return readListItem({
          item: child,
          marker: isOrdered ? `${itemNumber}.` : '•',
          depth,
        });
      }

      if (LIST_TAGS.has(tag)) {
        return readListItems({ list: child, depth: depth + 1 });
      }

      const text = readText({ node: child, depth }).trim();

      return isNonEmptyString(text)
        ? `${LIST_INDENT.repeat(depth)}${text}\n`
        : '';
    })
    .join('');
};

const readText = ({ node, depth }: { node: Node; depth: number }): string => {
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

  if (LIST_TAGS.has(tag)) {
    return `${readListItems({ list: node, depth })}\n`;
  }

  if (tag === 'li') {
    return readListItem({ item: node, marker: '•', depth });
  }

  const text = Array.from(node.childNodes)
    .map((child) => readText({ node: child, depth }))
    .join('');

  // A link shows where it goes, so the person approving can spot a misleading one
  if (tag === 'a') {
    const href = node.getAttribute('href');

    return isDefined(href) && href !== text ? `${text} (${href})` : text;
  }

  return LINE_BLOCK_TAGS.has(tag) ? `${text}\n\n` : text;
};

// The approval card shows the email as the person will read it, not its stored document
export const getEmailBodyText = (body: unknown): string | null => {
  if (!isEmailBody(body)) {
    return null;
  }

  const html = getEmailBodyHtml(body);

  if (!isNonEmptyString(html)) {
    return '';
  }

  return Array.from(
    new DOMParser().parseFromString(html, 'text/html').body.childNodes,
  )
    .map((node) => readText({ node, depth: 0 }))
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};
