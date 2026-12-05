export type FrontComponentMcpAppScriptModules = {
  frontComponent: string;
  sharedDependencies: string | null;
  sdkClient: { core: string; metadata: string } | null;
};
