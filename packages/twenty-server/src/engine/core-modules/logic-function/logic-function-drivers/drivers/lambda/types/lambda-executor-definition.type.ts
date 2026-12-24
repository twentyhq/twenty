import { type LambdaExecutorBundle } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-bundle.type';

export type LambdaExecutorDefinition = {
  functionName: string;
  workspaceId: string;
  bundles: LambdaExecutorBundle[];
  // Undefined when the code comes with each run instead of being installed.
  bundleChecksum: string | undefined;
  minimumExecutorVersion: number;
  shouldVerifyBundles: boolean;
};
