export type ChatAttachmentDocumentPreview =
  | { type: 'pdf'; imageUrl: string }
  | { type: 'text'; text: string };
