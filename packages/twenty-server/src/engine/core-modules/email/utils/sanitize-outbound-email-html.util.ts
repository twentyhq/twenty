import DOMPurify from 'dompurify';
import { createOutboundEmailHtmlSanitizer } from 'twenty-shared/utils';

type OutboundEmailSanitizers = {
  purifier: ReturnType<typeof DOMPurify>;
  sanitizeHtml: (html: string) => string;
};

let sanitizersPromise: Promise<OutboundEmailSanitizers> | undefined;

const SUBJECT_CONTROL_CHARACTERS_PATTERN =
  /[\u0000-\u001f\u007f\u0080-\u009f]+/g;

const getSanitizers = (): Promise<OutboundEmailSanitizers> => {
  sanitizersPromise ??= import('jsdom').then(({ JSDOM }) => {
    const purifier = DOMPurify(new JSDOM('').window);

    return {
      purifier,
      sanitizeHtml: createOutboundEmailHtmlSanitizer(purifier),
    };
  });

  return sanitizersPromise;
};

export const sanitizeOutboundEmailHtml = async (
  html: string,
): Promise<string> => (await getSanitizers()).sanitizeHtml(html);

export const sanitizeOutboundEmailSubject = async (
  subject: string,
): Promise<string> => {
  const sanitizedSubject = (await getSanitizers()).purifier.sanitize(subject, {
    ALLOWED_ATTR: [],
    ALLOWED_TAGS: [],
    RETURN_DOM_FRAGMENT: true,
  });

  return (sanitizedSubject.textContent ?? '').replace(
    SUBJECT_CONTROL_CHARACTERS_PATTERN,
    ' ',
  );
};
