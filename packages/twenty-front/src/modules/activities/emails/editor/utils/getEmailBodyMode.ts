import { isNonEmptyString } from '@sniptt/guards';
import {
  type EmailDocumentMode,
  getEmailDocumentMode,
  isPlainObject,
  parseJson,
} from 'twenty-shared/utils';

export const getEmailBodyMode = (
  body: string | null | undefined,
): EmailDocumentMode => {
  const document = isNonEmptyString(body) ? parseJson<unknown>(body) : null;

  return isPlainObject(document) && Array.isArray(document.content)
    ? getEmailDocumentMode({ content: document.content })
    : { type: 'rich' };
};
