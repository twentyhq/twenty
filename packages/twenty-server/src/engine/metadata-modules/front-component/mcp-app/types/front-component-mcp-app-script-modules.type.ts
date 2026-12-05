export type FrontComponentMcpAppScriptModules = {
  runtime: string;
  frontComponent: string;
  sharedDependencies: string | null;
  sdkClient: { core: string; metadata: string } | null;
};
