export const isPlainTextMimeType = (mimeType: string): boolean =>
  mimeType.startsWith('text/') || mimeType === 'application/json';
