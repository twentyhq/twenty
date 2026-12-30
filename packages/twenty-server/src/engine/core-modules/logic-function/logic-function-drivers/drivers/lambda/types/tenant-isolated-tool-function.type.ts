export type TenantIsolatedToolFunction = {
  functionNamePrefix: string;
  handlerCode: string;
  memoryMb: number;
  timeoutSeconds: number;
  invokeTimeoutMs: number;
};
