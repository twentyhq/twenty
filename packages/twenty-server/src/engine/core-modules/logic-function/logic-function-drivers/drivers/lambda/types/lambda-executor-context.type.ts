import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type ExecutableFlatLogicFunction } from 'src/engine/core-modules/logic-function/logic-function-drivers/types/executable-flat-logic-function.type';

export type LambdaExecutorContext = {
  flatLogicFunction: ExecutableFlatLogicFunction;
  flatApplication: FlatApplication;
  isEgressProxied: boolean;
};
