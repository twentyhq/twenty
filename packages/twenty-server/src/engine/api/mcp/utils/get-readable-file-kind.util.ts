import { type ReadableFileKind } from 'src/engine/api/mcp/types/readable-file-kind.type';

const MODEL_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
]);

export const getReadableFileKind = (
  mimeType: string,
): ReadableFileKind | undefined => {
  if (mimeType === 'application/pdf') {
    return 'pdf';
  }

  if (
    mimeType ===
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx';
  }

  if (
    mimeType ===
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ) {
    return 'xlsx';
  }

  if (mimeType.startsWith('text/') || mimeType === 'application/json') {
    return 'text';
  }

  if (MODEL_IMAGE_MIME_TYPES.has(mimeType)) {
    return 'image';
  }

  return undefined;
};
