import DOMPurify from 'dompurify';
import {
  keepOnlyContentTypeHttpEquiv,
  sanitizeOutboundEmailHtmlWithPurifier,
} from 'twenty-shared/utils';

const emailHtmlPreviewPurifier = DOMPurify();

emailHtmlPreviewPurifier.addHook(
  'uponSanitizeAttribute',
  keepOnlyContentTypeHttpEquiv,
);

// Same rules as the server applies before sending, so the preview shows what recipients get.
export const sanitizeEmailHtmlPreview = (html: string): string =>
  sanitizeOutboundEmailHtmlWithPurifier(emailHtmlPreviewPurifier, html);
