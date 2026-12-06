// Fetched by the view through an app-only tool, so it can carry the reader's credentials
export type FrontComponentMcpAppSession = {
  userId: string;
  applicationAccessToken: string;
  applicationVariables: Record<string, string>;
  frontComponentUrl: string;
};
