import { type CallToolResult } from '@modelcontextprotocol/client';
import { MCP_APP_VIEW_ONLY_RESULT_META_KEY } from 'twenty-shared/application';

import { requestFrontComponentMcpAppSessionOrThrow } from '@/mcp-app/utils/requestFrontComponentMcpAppSessionOrThrow';

const SESSION = {
  userId: 'user-id',
  applicationAccessToken: 'application-access-token',
  applicationVariables: { REGION: 'eu' },
  frontComponentUrl:
    'https://api.example.com/front-component-modules/grant/component.mjs',
};

const requestSession = (result: CallToolResult) =>
  requestFrontComponentMcpAppSessionOrThrow({
    app: { callServerTool: async () => result },
    frontComponentId: 'front-component-id',
  });

describe('requestFrontComponentMcpAppSessionOrThrow', () => {
  it('reads the session from the result metadata', async () => {
    await expect(
      requestSession({
        content: [{ type: 'text', text: 'Result delivered to the view' }],
        _meta: { [MCP_APP_VIEW_ONLY_RESULT_META_KEY]: SESSION },
      }),
    ).resolves.toEqual(SESSION);
  });

  it('rejects a session sent as structured content', async () => {
    await expect(
      requestSession({ content: [], structuredContent: SESSION }),
    ).rejects.toThrow();
  });

  it('surfaces the error text of a failed call', async () => {
    await expect(
      requestSession({
        content: [{ type: 'text', text: 'Front component not found' }],
        isError: true,
      }),
    ).rejects.toThrow('Front component not found');
  });
});
