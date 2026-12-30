export type LambdaSandboxRunOutcome =
  | { type: 'succeeded'; result: unknown }
  | { type: 'timedOut' }
  | { type: 'failed'; reason: string };
