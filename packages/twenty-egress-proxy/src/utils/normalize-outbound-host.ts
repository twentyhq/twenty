export const normalizeOutboundHost = (host: string): string => {
  const lowerCaseHost = host.toLowerCase();
  const unbracketedHost =
    lowerCaseHost.startsWith('[') && lowerCaseHost.endsWith(']')
      ? lowerCaseHost.slice(1, -1)
      : lowerCaseHost;

  return unbracketedHost.endsWith('.')
    ? unbracketedHost.slice(0, -1)
    : unbracketedHost;
};
