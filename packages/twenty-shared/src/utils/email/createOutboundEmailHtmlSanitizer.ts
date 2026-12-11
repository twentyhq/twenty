import { isDefined } from '@/utils/validation/isDefined';

type SanitizedAttribute = {
  attrName: string;
  attrValue: string;
  keepAttr: boolean;
};

// The purifier is passed in: the server builds one on jsdom, the browser on its own window.
type OutboundEmailPurifier = {
  sanitize: (
    html: string,
    config: {
      WHOLE_DOCUMENT: boolean;
      ADD_TAGS?: string[];
      ADD_ATTR?: string[];
    },
  ) => string;
  addHook: (
    entryPoint: 'uponSanitizeAttribute',
    hook: (node: { nodeName: string }, attribute: SanitizedAttribute) => void,
  ) => void;
};

// http-equiv="refresh" can redirect the reader.
const keepOnlyContentTypeHttpEquiv = (
  node: { nodeName: string },
  attribute: SanitizedAttribute,
): void => {
  if (
    node.nodeName === 'META' &&
    attribute.attrName === 'http-equiv' &&
    attribute.attrValue.trim().toLowerCase() !== 'content-type'
  ) {
    attribute.keepAttr = false;
  }
};

const MAX_DOCTYPE_LENGTH = 512;

const isWhitespace = (character: string | undefined): boolean =>
  isDefined(character) && /\s/u.test(character);

type HtmlDocumentPreamble = {
  isWholeDocument: boolean;
  doctype?: string;
};

const findDoctypeEnd = ({
  html,
  start,
}: {
  html: string;
  start: number;
}): number | undefined => {
  const searchEnd = Math.min(html.length, start + MAX_DOCTYPE_LENGTH);
  let quote: '"' | "'" | undefined;

  for (let cursor = start + '<!doctype'.length; cursor < searchEnd; cursor++) {
    const character = html[cursor];

    if (isDefined(quote)) {
      if (character === quote) {
        quote = undefined;
      }

      continue;
    }

    if (character === '"' || character === "'") {
      quote = character;
    } else if (character === '>') {
      return cursor;
    }
  }

  return undefined;
};

const isHtmlDoctype = (doctype: string): boolean => {
  let cursor = '<!doctype'.length;

  if (!isWhitespace(doctype[cursor])) {
    return false;
  }

  while (isWhitespace(doctype[cursor])) {
    cursor += 1;
  }

  return (
    doctype.slice(cursor, cursor + 'html'.length).toLowerCase() === 'html' &&
    (doctype[cursor + 'html'.length] === '>' ||
      isWhitespace(doctype[cursor + 'html'.length]))
  );
};

const inspectHtmlDocumentPreamble = (html: string): HtmlDocumentPreamble => {
  let cursor = 0;

  while (cursor < html.length) {
    while (isWhitespace(html[cursor])) {
      cursor += 1;
    }

    if (!html.startsWith('<!--', cursor)) {
      break;
    }

    const commentEnd = html.indexOf('-->', cursor + 4);

    if (commentEnd === -1) {
      return { isWholeDocument: false };
    }

    cursor = commentEnd + 3;
  }

  const normalizedStart = html.slice(cursor, cursor + 10).toLowerCase();

  const startsWithDoctype =
    normalizedStart.startsWith('<!doctype') &&
    (html[cursor + 9] === '>' || isWhitespace(html[cursor + 9]));

  if (startsWithDoctype) {
    const doctypeEnd = findDoctypeEnd({ html, start: cursor });
    const doctype = isDefined(doctypeEnd)
      ? html.slice(cursor, doctypeEnd + 1)
      : undefined;

    return {
      isWholeDocument: true,
      ...(isDefined(doctype) && isHtmlDoctype(doctype) && { doctype }),
    };
  }

  return {
    isWholeDocument:
      normalizedStart.startsWith('<html') &&
      (html[cursor + 5] === '>' || isWhitespace(html[cursor + 5])),
  };
};

const sanitizeHtml = ({
  purifier,
  html,
}: {
  purifier: OutboundEmailPurifier;
  html: string;
}): string => {
  const preamble = inspectHtmlDocumentPreamble(html);
  const sanitizedHtml = purifier.sanitize(html, {
    WHOLE_DOCUMENT: preamble.isWholeDocument,
    ...(preamble.isWholeDocument && {
      ADD_TAGS: ['meta'],
      ADD_ATTR: ['charset', 'content', 'http-equiv', 'name'],
    }),
  });

  // Restore the doctype DOMPurify strips (standards mode); conditional comments stay stripped to avoid a sanitizer bypass.
  return isDefined(preamble.doctype)
    ? `${preamble.doctype}${sanitizedHtml}`
    : sanitizedHtml;
};

// Owns the whole config, hooks included, so the editor preview and the send cannot drift apart.
export const createOutboundEmailHtmlSanitizer = (
  purifier: OutboundEmailPurifier,
): ((html: string) => string) => {
  purifier.addHook('uponSanitizeAttribute', keepOnlyContentTypeHttpEquiv);

  return (html) => sanitizeHtml({ purifier, html });
};
