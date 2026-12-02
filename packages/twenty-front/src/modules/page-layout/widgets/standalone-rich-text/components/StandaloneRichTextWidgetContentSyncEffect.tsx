import { type Editor } from '@tiptap/core';
import { useLayoutEffect } from 'react';

import { getStorableEditorDocument } from '@/advanced-text-editor/utils/getStorableEditorDocument';
import { serializeJsonContentAsAdvancedTextEditorDocument } from '@/advanced-text-editor/utils/serializeJsonContentAsAdvancedTextEditorDocument';
import { syncAdvancedTextEditorState } from '@/advanced-text-editor/utils/syncAdvancedTextEditorState';
import { STANDALONE_RICH_TEXT_EDITOR_PROFILE } from '@/page-layout/widgets/standalone-rich-text/constants/StandaloneRichTextEditorProfile';

export const StandaloneRichTextWidgetContentSyncEffect = ({
  editor,
  body,
}: {
  editor: Editor;
  body?: string;
}) => {
  useLayoutEffect(() => {
    const localBody = serializeJsonContentAsAdvancedTextEditorDocument(
      getStorableEditorDocument(editor),
    );
    if (localBody === body) {
      return;
    }

    syncAdvancedTextEditorState({
      editor,
      value: body ?? null,
      readonly: !editor.isEditable,
      parseLegacyDocument:
        STANDALONE_RICH_TEXT_EDITOR_PROFILE.parseLegacyDocument,
    });
  }, [body, editor]);

  return null;
};
