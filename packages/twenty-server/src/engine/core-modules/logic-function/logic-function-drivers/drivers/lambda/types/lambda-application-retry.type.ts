import { type LambdaApplicationRun } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-application-run.type';

export type LambdaApplicationRetry = LambdaApplicationRun & {
  handlerName: string;
};
