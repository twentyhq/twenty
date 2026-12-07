export type FrontComponentSharedRuntimeApi = {
  loadSharedDependencies: (
    source: string,
  ) => Promise<{ namespaceId: string; exportNames: string[] }>;
  getSharedDependencies: (namespaceId: string) => Record<string, unknown>;
  registerSurface: (surfaceWindow: Window) => void;
  unregisterSurface: (surfaceWindow: Window) => void;
};
