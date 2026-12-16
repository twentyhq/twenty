import {
  buildEmailDocument as buildEmailDocumentFromNodes,
  convertTextToTipTapNodes,
  type EmailDocument,
  TIPTAP_NODE_TYPES,
} from 'twenty-shared/utils';

export const buildEmailDocument = (text: string): EmailDocument =>
  buildEmailDocumentFromNodes([
    {
      type: TIPTAP_NODE_TYPES.PARAGRAPH,
      content: convertTextToTipTapNodes(text, []),
    },
  ]);
