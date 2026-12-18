export type LambdaSandboxInvocation<TPayload> = {
  payload: TPayload;
  egressProxyUrl?: string;
};
