import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type LambdaExecutorDefinition } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-executor-definition.type';

export type LambdaExecutorContext = {
  executorDefinition: LambdaExecutorDefinition;
  flatApplication: FlatApplication;
  isEgressProxied: boolean;
};
