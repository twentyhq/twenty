export declare const getYarnInstallEnvironment: (options: {
  directory: string;
  env?: NodeJS.ProcessEnv;
  hostEnvironment?: NodeJS.ProcessEnv;
}) => NodeJS.ProcessEnv;

export declare const installYarnDependencies: (options: {
  directory: string;
  yarnEngineDirectory: string;
  args: string[];
  env?: NodeJS.ProcessEnv;
  proxyUrl?: string;
  timeout?: number;
}) => Promise<{ stdout: string; stderr: string }>;
