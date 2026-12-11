import { isNonEmptyString } from '@sniptt/guards';
import {
  type EmailDocumentMode,
  getEmailDocumentMode,
  parseEmailDocument,
  parseJson,
} from 'twenty-shared/utils';

export const getEmailBodyMode = (
  body: string | null | undefined,
): EmailDocumentMode => {
  if (!isNonEmptyString(body)) {
    return { type: 'rich' };
  }

  const result = parseEmailDocument(parseJson<unknown>(body));

  return result.success
    ? getEmailDocumentMode(result.document)
    : { type: 'rich' };
};
