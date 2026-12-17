export type IsolatedFunctionInvocation<TPayload> = {
  payload: TPayload;
  egressProxyUrl?: string;
};
