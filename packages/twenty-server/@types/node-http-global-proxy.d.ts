// Node 25.4 API that @types/node 24 does not declare yet
declare module 'http' {
  function setGlobalProxyFromEnv(proxyEnv: Record<string, string>): () => void;
}
