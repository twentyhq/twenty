import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

// The flag describes the installed bundle, which a live function does not have.
export const canLogicFunctionUseSdkClientCore = ({
  executionMode,
  usesSdkClientCore,
}: Pick<FlatLogicFunction, 'executionMode' | 'usesSdkClientCore'>): boolean =>
  executionMode !== LogicFunctionExecutionMode.PREBUILT ||
  usesSdkClientCore !== false;
