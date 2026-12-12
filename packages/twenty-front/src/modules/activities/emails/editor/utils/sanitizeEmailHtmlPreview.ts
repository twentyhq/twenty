import DOMPurify from 'dompurify';
import { createOutboundEmailHtmlSanitizer } from 'twenty-shared/utils';

// Same rules as the server applies before sending, so the preview shows what recipients get.
export const sanitizeEmailHtmlPreview =
  createOutboundEmailHtmlSanitizer(DOMPurify());
