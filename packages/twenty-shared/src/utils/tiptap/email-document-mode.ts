export type EmailDocumentMode =
  | { type: 'rich' }
  | { type: 'html'; html: string };
