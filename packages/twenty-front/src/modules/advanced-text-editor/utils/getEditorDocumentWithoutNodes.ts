import { type Editor, type JSONContent } from '@tiptap/core';
import { type Node } from '@tiptap/pm/model';

export const getEditorDocumentWithoutNodes = ({
  editor,
  shouldRemoveNode,
}: {
  editor: Editor;
  shouldRemoveNode: (node: Node) => boolean;
}): JSONContent => {
  const removedNodeRanges: { from: number; to: number }[] = [];

  editor.state.doc.descendants((node, position) => {
    if (shouldRemoveNode(node)) {
      removedNodeRanges.push({
        from: position,
        to: position + node.nodeSize,
      });

      return false;
    }
  });

  if (removedNodeRanges.length === 0) {
    return editor.getJSON();
  }

  const transaction = editor.state.tr;

  for (const { from, to } of removedNodeRanges.reverse()) {
    transaction.delete(from, to);
  }

  return transaction.doc.toJSON();
};
