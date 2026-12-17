export type TenantIsolatedToolFunction = {
  functionNamePrefix: string;
  buildHandlerCode: () => Promise<string>;
  memoryMb: number;
  timeoutSeconds: number;
  invokeTimeoutMs: number;
};
