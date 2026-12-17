import { type Editor } from '@tiptap/core';

import { getEditorDocumentWithoutNodes } from '@/advanced-text-editor/utils/getEditorDocumentWithoutNodes';
import { isUploadingNode } from '@/advanced-text-editor/utils/isUploadingNode';
import { serializeJsonContentAsAdvancedTextEditorDocument } from '@/advanced-text-editor/utils/serializeJsonContentAsAdvancedTextEditorDocument';

export const serializeAdvancedTextEditorDocument = (editor: Editor): string =>
  serializeJsonContentAsAdvancedTextEditorDocument(
    getEditorDocumentWithoutNodes({
      editor,
      shouldRemoveNode: isUploadingNode,
    }),
  );
