import isEqual from 'lodash.isequal';
import {
  type EmailDocumentNode,
  isDefined,
  isNonEmptyArray,
  TIPTAP_MARK_TYPES,
  TIPTAP_NODE_TYPES,
  type TipTapNode,
} from 'twenty-shared/utils';

import { convertMarkdownToRichTextDocument } from 'src/engine/core-modules/record-transformer/utils/convert-markdown-to-rich-text-document.util';

const EMAIL_MAX_HEADING_LEVEL = 3;

// emails have no code mark, so inline code keeps only its text and joins the text around it
const removeCodeMarks = (nodes: TipTapNode[]): TipTapNode[] => {
  const emailNodes: TipTapNode[] = [];

  for (const { marks, ...node } of nodes) {
    const emailMarks = marks?.filter(
      (mark) => mark.type !== TIPTAP_MARK_TYPES.CODE,
    );
    const emailNode: TipTapNode = isNonEmptyArray(emailMarks)
      ? { ...node, marks: emailMarks }
      : node;
    const previousNode = emailNodes[emailNodes.length - 1];

    if (
      emailNode.type === TIPTAP_NODE_TYPES.TEXT &&
      previousNode?.type === TIPTAP_NODE_TYPES.TEXT &&
      isEqual(previousNode.marks, emailNode.marks)
    ) {
      previousNode.text = `${previousNode.text}${emailNode.text}`;
      continue;
    }

    emailNodes.push(emailNode);
  }

  return emailNodes;
};

const adaptNodeToEmail = (node: TipTapNode): TipTapNode => {
  const emailNode =
    node.type === TIPTAP_NODE_TYPES.HEADING
      ? {
          ...node,
          attrs: {
            ...node.attrs,
            level: Math.min(Number(node.attrs?.level), EMAIL_MAX_HEADING_LEVEL),
          },
        }
      : node;

  if (!isDefined(emailNode.content)) {
    return emailNode;
  }

  return {
    ...emailNode,
    content: removeCodeMarks(emailNode.content.map(adaptNodeToEmail)),
  };
};

export const convertMarkdownToEmailNodes = (
  markdown: string,
): EmailDocumentNode[] =>
  (convertMarkdownToRichTextDocument(markdown).content ?? []).map(
    adaptNodeToEmail,
  );
