import { getFrontComponentDraftOriginOrThrow } from 'src/engine/metadata-modules/ai/ai-front-component/utils/get-front-component-draft-origin-or-throw.util';

describe('getFrontComponentDraftOriginOrThrow', () => {
  it('keeps chat drafts bound to their thread', () => {
    expect(getFrontComponentDraftOriginOrThrow({ threadId: 'thread' })).toEqual(
      { threadId: 'thread' },
    );
    expect(() => getFrontComponentDraftOriginOrThrow({})).toThrow();
  });

  it('binds MCP drafts to the authenticated client, even if a thread is supplied', () => {
    expect(
      getFrontComponentDraftOriginOrThrow({
        isMcpClientCall: true,
        threadId: 'thread',
        authContext: {
          type: 'user',
          application: { id: 'client' },
        },
      }),
    ).toEqual({ mcpApplicationId: 'client' });
  });

  it('rejects machine callers without falling back to chat', () => {
    expect(() =>
      getFrontComponentDraftOriginOrThrow({
        isMcpClientCall: true,
        threadId: 'thread',
        authContext: { type: 'apiKey' },
      }),
    ).toThrow();
  });
});
