import DOMPurify from 'dompurify';
import {
  keepOnlyContentTypeHttpEquiv,
  sanitizeOutboundEmailHtmlWithPurifier,
} from 'twenty-shared/utils';

let purifierPromise: Promise<ReturnType<typeof DOMPurify>> | undefined;

const SUBJECT_CONTROL_CHARACTERS_PATTERN =
  /[\u0000-\u001f\u007f\u0080-\u009f]+/g;

const getPurifier = (): Promise<ReturnType<typeof DOMPurify>> => {
  purifierPromise ??= import('jsdom').then(({ JSDOM }) => {
    const purifier = DOMPurify(new JSDOM('').window);

    purifier.addHook('uponSanitizeAttribute', keepOnlyContentTypeHttpEquiv);

    return purifier;
  });

  return purifierPromise;
};

export const sanitizeOutboundEmailHtml = async (
  html: string,
): Promise<string> =>
  sanitizeOutboundEmailHtmlWithPurifier(await getPurifier(), html);

export const sanitizeOutboundEmailSubject = async (
  subject: string,
): Promise<string> => {
  const sanitizedSubject = (await getPurifier()).sanitize(subject, {
    ALLOWED_ATTR: [],
    ALLOWED_TAGS: [],
    RETURN_DOM_FRAGMENT: true,
  });

  return (sanitizedSubject.textContent ?? '').replace(
    SUBJECT_CONTROL_CHARACTERS_PATTERN,
    ' ',
  );
};
