import { type SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { SearchHelpCenterTool } from 'src/engine/core-modules/tool/tools/search-help-center-tool/search-help-center-tool';

jest.mock(
  'src/engine/core-modules/secure-http-client/secure-http-client.service',
  () => ({
    SecureHttpClientService: class {},
  }),
);

const search = (passages: string[]) => {
  const content = passages.map((text) => ({ type: 'text', text }));
  const post = jest.fn().mockResolvedValue({
    data: `event: message\ndata: ${JSON.stringify({ result: { content } })}\n\n`,
  });
  const tool = new SearchHelpCenterTool({
    getHttpClient: () => ({ post }),
  } as unknown as SecureHttpClientService);

  return tool.execute(
    { query: 'dashboard sharing' },
    { workspaceId: 'workspace-id' },
  );
};

describe('SearchHelpCenterTool', () => {
  it('numbers passages in source order and preserves only the supplied links', async () => {
    const first =
      'Link: https://docs.twenty.com/example\nContent: Dashboard sharing';
    const second = 'Select Share in the dashboard toolbar.';
    const output = await search([first, second]);

    expect(output.success).toBe(true);
    expect(output.result).toEqual([`[1] ${first}`, `[2] ${second}`]);
    expect(output.message).toContain('supported by these passages');
    expect(output.message).toContain('details you could not verify');
  });

  it('reports missing evidence when there are no passages', async () => {
    const output = await search([]);

    expect(output.success).toBe(true);
    expect(output.result).toEqual([]);
    expect(output.message).toContain('No documentation found');
  });
});
