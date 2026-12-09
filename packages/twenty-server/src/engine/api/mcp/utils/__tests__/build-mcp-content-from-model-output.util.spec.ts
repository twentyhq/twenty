import { buildMcpContentFromModelOutput } from 'src/engine/api/mcp/utils/build-mcp-content-from-model-output.util';

describe('buildMcpContentFromModelOutput', () => {
  it('should turn text and inline images into MCP content blocks', () => {
    expect(
      buildMcpContentFromModelOutput([
        { type: 'text', text: 'The image follows.' },
        {
          type: 'file',
          data: { type: 'data', data: 'aW1hZ2U=' },
          mediaType: 'image/png',
        },
      ]),
    ).toEqual([
      { type: 'text', text: 'The image follows.' },
      { type: 'image', data: 'aW1hZ2U=', mimeType: 'image/png' },
    ]);
  });

  it('should drop files that are not inline images', () => {
    expect(
      buildMcpContentFromModelOutput([
        {
          type: 'file',
          data: { type: 'data', data: 'cGRm' },
          mediaType: 'application/pdf',
        },
      ]),
    ).toEqual([]);
  });
});
