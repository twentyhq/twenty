import {
  type JSONContent,
  reactMarkupFromJSON,
  renderEmail,
  toPlainText,
} from 'twenty-emails';
import { type EmailDocument, getEmailDocumentMode } from 'twenty-shared/utils';

import { type CompiledOutboundEmailContent } from 'src/engine/core-modules/email/types/compiled-outbound-email-content.type';
import { sanitizeOutboundEmailHtml } from 'src/engine/core-modules/email/utils/sanitize-outbound-email-html.util';

type CompileOutboundEmailContentArgs = {
  document: EmailDocument;
  shouldPrettify?: boolean;
};

export const compileOutboundEmailContent = async ({
  document,
  shouldPrettify = false,
}: CompileOutboundEmailContentArgs): Promise<CompiledOutboundEmailContent> => {
  const mode = getEmailDocumentMode(document);
  const html = await sanitizeOutboundEmailHtml(
    mode.type === 'html'
      ? mode.html
      : await renderEmail(reactMarkupFromJSON(document as JSONContent), {
          pretty: shouldPrettify,
        }),
  );

  return {
    html,
    plainText: toPlainText(html),
  };
};
