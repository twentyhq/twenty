import {
  type EmailDocumentNode,
  getEmailDocumentMode,
  isEmailDocumentShape,
  parseJson,
  TIPTAP_NODE_TYPES,
} from 'twenty-shared/utils';

const convertNode = (node: EmailDocumentNode): EmailDocumentNode => ({
  ...node,
  ...(node.type === TIPTAP_NODE_TYPES.HTML_DOCUMENT && {
    type: TIPTAP_NODE_TYPES.HTML,
  }),
  ...(Array.isArray(node.content) && {
    content: node.content.map(convertNode),
  }),
});

const containsHtmlDocument = (node: EmailDocumentNode): boolean =>
  node.type === TIPTAP_NODE_TYPES.HTML_DOCUMENT ||
  (node.content ?? []).some(containsHtmlDocument);

// An htmlDocument next to other blocks rendered as an embedded block, which is
// exactly what an html snippet is; only a lone htmlDocument is HTML mode.
export const convertMixedHtmlDocumentBlocksToHtmlSnippets = (
  serializedBody: string,
): string | undefined => {
  const parsedBody = parseJson<unknown>(serializedBody);

  if (!isEmailDocumentShape(parsedBody)) {
    return undefined;
  }

  const document: EmailDocumentNode = parsedBody;

  if (
    getEmailDocumentMode(document).type === 'html' ||
    !containsHtmlDocument(document)
  ) {
    return undefined;
  }

  return JSON.stringify(convertNode(document));
};
