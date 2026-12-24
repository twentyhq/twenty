import { NON_PERSISTED_EXECUTOR_NAME_PREFIXES } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/non-persisted-executor-name-prefixes';
import { LAMBDA_EXECUTOR_MINIMUM_VERSION } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { getLogicFunctionLambdaExecutorDefinitionOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-logic-function-lambda-executor-definition-or-throw.util';
import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { LogicFunctionExceptionCode } from 'src/engine/metadata-modules/logic-function/logic-function.exception';

const PREBUILT_LOGIC_FUNCTION = {
  id: 'logic-function-id',
  workspaceId: 'workspace-id',
  executionMode: LogicFunctionExecutionMode.PREBUILT,
  builtHandlerPath: 'dist/handler.mjs',
  checksum: 'checksum',
};

describe('getLogicFunctionLambdaExecutorDefinitionOrThrow', () => {
  it('installs the single bundle of a prebuilt function', () => {
    expect(
      getLogicFunctionLambdaExecutorDefinitionOrThrow(PREBUILT_LOGIC_FUNCTION),
    ).toEqual({
      functionName: 'logic-function-id',
      workspaceId: 'workspace-id',
      bundles: [
        {
          logicFunctionId: 'logic-function-id',
          builtHandlerPath: 'dist/handler.mjs',
          checksum: 'checksum',
          filePath: 'prebuilt-logic-function.mjs',
        },
      ],
      bundleChecksum: 'checksum',
      minimumExecutorVersion: LAMBDA_EXECUTOR_MINIMUM_VERSION,
      shouldVerifyBundles: false,
    });
  });

  it('installs no bundle for a live code step', () => {
    expect(
      getLogicFunctionLambdaExecutorDefinitionOrThrow({
        ...PREBUILT_LOGIC_FUNCTION,
        executionMode: LogicFunctionExecutionMode.LIVE,
        checksum: null,
        executorNamePrefix:
          NON_PERSISTED_EXECUTOR_NAME_PREFIXES.WORKFLOW_CODE_STEP,
      }),
    ).toEqual({
      functionName: 'workflow-code-step-logic-function-id',
      workspaceId: 'workspace-id',
      bundles: [],
      bundleChecksum: undefined,
      minimumExecutorVersion: LAMBDA_EXECUTOR_MINIMUM_VERSION,
      shouldVerifyBundles: false,
    });
  });

  it('refuses a prebuilt function without a checksum', () => {
    expect(() =>
      getLogicFunctionLambdaExecutorDefinitionOrThrow({
        ...PREBUILT_LOGIC_FUNCTION,
        checksum: null,
      }),
    ).toThrow(
      expect.objectContaining({
        code: LogicFunctionExceptionCode.LOGIC_FUNCTION_PREBUILT_BUNDLE_NOT_INSTALLED,
      }),
    );
  });
});
