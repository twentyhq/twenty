import { randomUUID } from 'crypto';

import {
  type EmailDocument,
  TEMPLATE_VARIABLE_PATTERN,
} from 'twenty-shared/utils';

import { compileOutboundEmailContent } from 'src/engine/core-modules/email/utils/compile-outbound-email-content.util';
import { resolveEmailDocumentBindings } from 'src/engine/core-modules/email/utils/resolve-email-document-bindings.util';

// Variables are swapped for opaque tokens while rendering: the renderer would
// escape the quotes in a fallback, and campaign variables need them literal.
export const compileEmailDocumentHtmlTemplate = async (
  document: EmailDocument,
): Promise<string> => {
  const tokenPrefix = `v${randomUUID().replace(/-/g, '')}`;
  const variables: string[] = [];

  const documentWithTokens = resolveEmailDocumentBindings(document, (value) =>
    value.replace(TEMPLATE_VARIABLE_PATTERN, (variable) => {
      variables.push(variable);

      return `${tokenPrefix}x${variables.length - 1}x`;
    }),
  );

  const { html } = await compileOutboundEmailContent({
    document: documentWithTokens,
    pretty: true,
  });

  return html.replace(
    new RegExp(`${tokenPrefix}x(\\d+)x`, 'g'),
    (token, index: string) => variables[Number(index)] ?? token,
  );
};
