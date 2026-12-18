declare module 'http' {
  function setGlobalProxyFromEnv(proxyEnv: Record<string, string>): () => void;
}
