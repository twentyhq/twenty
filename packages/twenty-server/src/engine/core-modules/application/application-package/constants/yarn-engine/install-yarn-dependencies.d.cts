export declare const CHILD_PROCESS_INHERITED_ENVIRONMENT_VARIABLE_NAMES: readonly string[];

export declare const installYarnDependencies: (options: {
  directory: string;
  yarnEngineDirectory: string;
  args: string[];
  env?: NodeJS.ProcessEnv;
  timeout?: number;
}) => Promise<{ stdout: string; stderr: string }>;
