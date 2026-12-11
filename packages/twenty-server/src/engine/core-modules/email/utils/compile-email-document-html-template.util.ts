import { randomUUID } from 'crypto';

import {
  type EmailDocument,
  TEMPLATE_VARIABLE_PATTERN,
} from 'twenty-shared/utils';

import { compileOutboundEmailContent } from 'src/engine/core-modules/email/utils/compile-outbound-email-content.util';
import { resolveEmailDocumentBindings } from 'src/engine/core-modules/email/utils/resolve-email-document-bindings.util';

// Variables become opaque tokens while rendering, so quoted fallbacks stay unescaped.
export const compileEmailDocumentHtmlTemplate = async ({
  document,
  shouldPrettify,
}: {
  document: EmailDocument;
  shouldPrettify: boolean;
}): Promise<string> => {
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
    shouldPrettify,
  });

  return html.replace(
    new RegExp(`${tokenPrefix}x(\\d+)x`, 'g'),
    (token, index: string) => variables[Number(index)] ?? token,
  );
};
