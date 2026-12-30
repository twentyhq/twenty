export type LambdaSandboxEgress =
  | { type: 'denyAll' }
  | { type: 'allowlist'; allowedOutboundHosts: string[] };
