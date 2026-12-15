import { type LogicFunctionTranspileParams } from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';
import { LOGIC_FUNCTION_RUNTIME } from 'src/engine/metadata-modules/logic-function/logic-function.entity';

export const buildCodeStepTranspileParams = (
  code: string,
): LogicFunctionTranspileParams => ({
  targetRuntime: LOGIC_FUNCTION_RUNTIME,
  sourceCode: code,
  sourceFileName: 'index.ts',
  builtFileName: 'index.mjs',
});
