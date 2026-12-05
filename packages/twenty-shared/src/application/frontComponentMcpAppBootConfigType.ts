// Baked into the cached MCP App document, so it must not depend on who reads it
export type FrontComponentMcpAppBootConfig = {
  frontComponentId: string;
  apiUrl: string;
  functionsBaseUrl: string | null;
  workspaceUrl: string;
};
