import { buildEmailDocument } from 'test/integration/utils/build-email-document.util';

export const serializeEmailBody = (text: string): string =>
  JSON.stringify(buildEmailDocument(text));
