import {
  buildEmailDocument,
  type EmailDocument,
  type EmailDocumentNode,
  isDefined,
  isNonEmptyArray,
  TIPTAP_MARK_TYPES,
  TIPTAP_NODE_TYPES,
  type TipTapNode,
} from 'twenty-shared/utils';

import { type EmailBodyBlock } from 'src/engine/core-modules/email/types/email-body-block.type';
import { convertMarkdownToRichTextDocument } from 'src/engine/core-modules/record-transformer/utils/convert-markdown-to-rich-text-document.util';

const EMAIL_MAX_HEADING_LEVEL = 3;

const convertRichTextNodeToEmailNode = ({
  marks,
  content,
  ...node
}: TipTapNode): TipTapNode => {
  const emailNode: TipTapNode = node;
  const emailMarks = marks?.filter(
    (mark) => mark.type !== TIPTAP_MARK_TYPES.CODE,
  );

  if (isNonEmptyArray(emailMarks)) {
    emailNode.marks = emailMarks;
  }

  if (isDefined(content)) {
    emailNode.content = content.map(convertRichTextNodeToEmailNode);
  }

  if (node.type === TIPTAP_NODE_TYPES.HEADING) {
    emailNode.attrs = {
      ...node.attrs,
      level: Math.min(Number(node.attrs?.level), EMAIL_MAX_HEADING_LEVEL),
    };
  }

  return emailNode;
};

const convertBlockToEmailNodes = (
  block: EmailBodyBlock,
): EmailDocumentNode[] => {
  switch (block.type) {
    case 'text':
      return (
        convertMarkdownToRichTextDocument(block.markdown).content ?? []
      ).map(convertRichTextNodeToEmailNode);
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
