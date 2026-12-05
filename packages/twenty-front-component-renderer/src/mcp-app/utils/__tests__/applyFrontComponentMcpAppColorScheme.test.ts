import { applyFrontComponentMcpAppColorScheme } from '@/mcp-app/utils/applyFrontComponentMcpAppColorScheme';

describe('applyFrontComponentMcpAppColorScheme', () => {
  it('should switch the root element between twenty-ui themes', () => {
    applyFrontComponentMcpAppColorScheme('dark');

    expect(document.documentElement.className).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');

    applyFrontComponentMcpAppColorScheme('light');

    expect(document.documentElement.className).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');
  });
});
