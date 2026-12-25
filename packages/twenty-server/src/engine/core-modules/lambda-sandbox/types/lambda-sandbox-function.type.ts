export type LambdaSandboxFunction = {
  name: string;
  handlerPathWithoutExtension: string;
  externalPackages: string[];
  memoryMb: number;
  timeoutSeconds: number;
};
