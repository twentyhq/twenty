import { getReadableFileKind } from 'src/engine/api/mcp/utils/get-readable-file-kind.util';

describe('getReadableFileKind', () => {
  it.each([
    ['application/pdf', 'pdf'],
    [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'docx',
    ],
    [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'xlsx',
    ],
    ['text/csv', 'text'],
    ['application/json', 'text'],
    ['image/png', 'image'],
    ['image/svg+xml', undefined],
    ['application/zip', undefined],
  ])('should read %p as %p', (mimeType, expected) => {
    expect(getReadableFileKind(mimeType)).toBe(expected);
  });
});
