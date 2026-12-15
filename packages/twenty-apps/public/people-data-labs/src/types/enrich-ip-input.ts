// Unknown on purpose: HTTP bodies and workflow variables reach the handler unvalidated.
export type EnrichIpInput = {
  ip?: unknown;
  minConfidence?: unknown;
};
