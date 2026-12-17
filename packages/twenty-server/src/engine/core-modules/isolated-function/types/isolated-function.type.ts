export type IsolatedFunction = {
  name: string;
  handlerPathWithoutExtension: string;
  externalPackages: string[];
  memoryMb: number;
  timeoutSeconds: number;
};
