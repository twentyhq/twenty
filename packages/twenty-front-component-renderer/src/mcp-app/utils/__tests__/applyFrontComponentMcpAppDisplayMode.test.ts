import { applyFrontComponentMcpAppDisplayMode } from '@/mcp-app/utils/applyFrontComponentMcpAppDisplayMode';

describe('applyFrontComponentMcpAppDisplayMode', () => {
  afterEach(() => {
    delete document.documentElement.dataset.mcpAppDisplayMode;
  });

  it('marks the document with the display mode the host reports', () => {
    applyFrontComponentMcpAppDisplayMode({ displayMode: 'fullscreen' });

    expect(document.documentElement.dataset.mcpAppDisplayMode).toBe(
      'fullscreen',
    );
  });

  it('treats a host that reports no display mode as inline', () => {
    applyFrontComponentMcpAppDisplayMode(undefined);

    expect(document.documentElement.dataset.mcpAppDisplayMode).toBe('inline');
  });
});
