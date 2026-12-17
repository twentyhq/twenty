export type IsolatedFunctionEgress =
  | { type: 'denyAll' }
  | { type: 'allowlist'; allowedOutboundHosts: string[] };
