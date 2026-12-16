import { type Editor, type JSONContent } from '@tiptap/core';
import { type Node } from '@tiptap/pm/model';
import {
  getTipTapFileUrlAttributeName,
  isDefined,
  isStorableRichTextUrl,
} from 'twenty-shared/utils';

import { getEditorDocumentWithoutNodes } from '@/advanced-text-editor/utils/getEditorDocumentWithoutNodes';

const isUnstorableUploadNode = (node: Node) => {
  const fileUrlAttributeName = getTipTapFileUrlAttributeName(node.type.name);

  return (
    isDefined(fileUrlAttributeName) &&
    !isStorableRichTextUrl(node.attrs[fileUrlAttributeName])
  );
};

export const getStorableEditorDocument = (editor: Editor): JSONContent =>
  getEditorDocumentWithoutNodes({
    editor,
    shouldRemoveNode: isUnstorableUploadNode,
  });
