import type { PostInstallHandler } from '@/sdk/define/logic-functions/install-payload-type';
import { type PreInstallLogicFunctionConfig } from '@/sdk/define/logic-functions/pre-install-logic-function-config';

export type PostInstallLogicFunctionConfig = Omit<
  PreInstallLogicFunctionConfig,
  'handler'
> & {
  handler: PostInstallHandler;
  shouldRunSynchronously?: boolean;
};
