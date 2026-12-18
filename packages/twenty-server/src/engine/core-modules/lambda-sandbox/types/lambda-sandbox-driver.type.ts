import { type LambdaSandboxEgress } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-egress.type';
import { type LambdaSandboxFunction } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-function.type';

export type LambdaSandboxDriver = {
  canEnforce(egress: LambdaSandboxEgress): boolean;
  invoke(params: {
    sandboxFunction: LambdaSandboxFunction;
    handlerCode: string;
    workspaceId: string;
    payload: unknown;
    egress: LambdaSandboxEgress;
  }): Promise<unknown>;
};
