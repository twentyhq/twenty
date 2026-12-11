import { type Editor } from '@tiptap/core';

import { EmailDocumentPreview } from '@/activities/emails/editor/components/EmailDocumentPreview';
import { type EmailPreviewDevice } from '@/activities/emails/types/EmailPreviewDevice';
import { useLiveEditorState } from '@/advanced-text-editor/hooks/useLiveEditorState';
import { serializeAdvancedTextEditorDocument } from '@/advanced-text-editor/utils/serializeAdvancedTextEditorDocument';

type EmailRichEditorLivePreviewProps = {
  editor: Editor;
  device: EmailPreviewDevice;
};

export const EmailRichEditorLivePreview = ({
  editor,
  device,
}: EmailRichEditorLivePreviewProps) => {
  const body = useLiveEditorState(editor, serializeAdvancedTextEditorDocument);

  return <EmailDocumentPreview body={body} minHeight={0} device={device} />;
};
