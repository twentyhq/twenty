// Baked into the cached MCP App document, so it must not depend on who reads it
export type FrontComponentMcpAppBootConfig = {
  frontComponentId: string;
  apiUrl: string;
  functionsBaseUrl: string | null;
  workspaceUrl: string;
};

// Fetched by the view through an app-only tool, so it can carry the reader's credentials
export type FrontComponentMcpAppSession = {
  userId: string;
  applicationAccessToken: string;
  applicationVariables: Record<string, string>;
};
