export const buildRefusalHeaders = (
  statusCode: number,
): Record<string, string> => ({
  ...(statusCode === 407
    ? { 'Proxy-Authenticate': 'Basic realm="twenty-egress-proxy"' }
    : {}),
  'Content-Length': '0',
  Connection: 'close',
});
