import { type EMAIL_DOCUMENT_SURFACES } from './email-document-surfaces';

export type EmailDocumentBlockNodeType =
  (typeof EMAIL_DOCUMENT_SURFACES)['designed']['blockNodeTypes'][number];
