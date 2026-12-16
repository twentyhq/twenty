import {
  buildEmailDocument,
  type EmailDocument,
  type EmailDocumentNode,
  TIPTAP_NODE_TYPES,
} from 'twenty-shared/utils';

import { type EmailBodyBlock } from 'src/engine/core-modules/email/types/email-body-block.type';
import { convertMarkdownToEmailNodes } from 'src/engine/core-modules/email/utils/convert-markdown-to-email-nodes.util';

const convertBlockToEmailNodes = (
  block: EmailBodyBlock,
): EmailDocumentNode[] => {
  switch (block.type) {
    case 'text':
      return convertMarkdownToEmailNodes(block.markdown);
    case 'image':
      return [
        {
          type: TIPTAP_NODE_TYPES.IMAGE,
          attrs: { src: block.src, alt: block.alt ?? null },
        },
      ];
  }
};

export const convertEmailBodyBlocksToEmailDocument = (
  blocks: EmailBodyBlock[],
): EmailDocument =>
  buildEmailDocument(blocks.flatMap(convertBlockToEmailNodes));
