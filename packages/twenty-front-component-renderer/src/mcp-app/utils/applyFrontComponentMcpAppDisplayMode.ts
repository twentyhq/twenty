import { type McpUiHostContext } from '@modelcontextprotocol/ext-apps';

export const applyFrontComponentMcpAppDisplayMode = (
  hostContext: Pick<McpUiHostContext, 'displayMode'> | undefined,
): void => {
  document.documentElement.dataset.mcpAppDisplayMode =
    hostContext?.displayMode ?? 'inline';
};
