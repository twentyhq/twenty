import { ISOLATED_FUNCTION_LAMBDA_INVOKE_TIMEOUT_MARGIN_MS } from 'src/engine/core-modules/isolated-function/constants/isolated-function-lambda-invoke-timeout-margin-ms.constant';
import { ISOLATED_FUNCTION_LAMBDA_MAX_INVOKE_PAYLOAD_BYTES } from 'src/engine/core-modules/isolated-function/constants/isolated-function-lambda-max-invoke-payload-bytes.constant';
import {
  IsolatedFunctionException,
  IsolatedFunctionExceptionCode,
} from 'src/engine/core-modules/isolated-function/exceptions/isolated-function.exception';
import { type IsolatedFunctionDriver } from 'src/engine/core-modules/isolated-function/types/isolated-function-driver.type';
import { type IsolatedFunctionEgress } from 'src/engine/core-modules/isolated-function/types/isolated-function-egress.type';
import { type IsolatedFunctionInvocation } from 'src/engine/core-modules/isolated-function/types/isolated-function-invocation.type';
import { type IsolatedFunctionIsolation } from 'src/engine/core-modules/isolated-function/types/isolated-function-isolation.type';
import { type IsolatedFunction } from 'src/engine/core-modules/isolated-function/types/isolated-function.type';
import { type LambdaNetworkService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-network.service';
import { type LambdaToolFunctionsService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-tool-functions.service';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';

export class LambdaIsolatedFunctionDriver implements IsolatedFunctionDriver {
  constructor(
    private readonly lambdaToolFunctionsService: LambdaToolFunctionsService,
    private readonly lambdaNetworkService: LambdaNetworkService,
  ) {}

  // Without the VPC, a Lambda reaches the internet directly and the egress proxy cannot filter it
  canEnforce(): boolean {
    return this.lambdaToolFunctionsService.isSystemFunctionVpcConfigured();
  }

  async invoke({
    isolatedFunction,
    handlerCode,
    workspaceId,
    payload,
    isolation,
  }: {
    isolatedFunction: IsolatedFunction;
    handlerCode: string;
    workspaceId: string;
    payload: unknown;
    isolation: IsolatedFunctionIsolation;
  }): Promise<unknown> {
    const invocation: IsolatedFunctionInvocation<unknown> = {
      payload,
      egressProxyUrl: await this.getEgressProxyUrl({
        isolatedFunction,
        workspaceId,
        egress: isolation.egress,
      }),
    };

    const invocationByteLength = Buffer.byteLength(JSON.stringify(invocation));

    if (
      invocationByteLength > ISOLATED_FUNCTION_LAMBDA_MAX_INVOKE_PAYLOAD_BYTES
    ) {
      throw new IsolatedFunctionException(
        `The input of ${isolatedFunction.name} is ${invocationByteLength} bytes, more than the ${ISOLATED_FUNCTION_LAMBDA_MAX_INVOKE_PAYLOAD_BYTES} a Lambda accepts`,
        IsolatedFunctionExceptionCode.PAYLOAD_TOO_LARGE,
      );
    }

    const resultPayload = await this.lambdaToolFunctionsService
      .invokeTenantIsolatedToolFunction({
        toolFunction: {
          functionNamePrefix: isolatedFunction.name,
          handlerCode,
          memoryMb: isolatedFunction.memoryMb,
          timeoutSeconds: isolatedFunction.timeoutSeconds,
          invokeTimeoutMs:
            isolatedFunction.timeoutSeconds * 1_000 +
            ISOLATED_FUNCTION_LAMBDA_INVOKE_TIMEOUT_MARGIN_MS,
        },
        tenantId: workspaceId,
        payload: invocation,
      })
      .catch((error: unknown) => {
        const isTimeout =
          error instanceof LogicFunctionException &&
          error.code ===
            LogicFunctionExceptionCode.LOGIC_FUNCTION_EXECUTION_TIMEOUT;

        throw new IsolatedFunctionException(
          `${isolatedFunction.name} did not complete in its Lambda`,
          isTimeout
            ? IsolatedFunctionExceptionCode.TIMED_OUT
            : IsolatedFunctionExceptionCode.INVOKE_FAILED,
        );
      });

    return JSON.parse(resultPayload);
  }

  private async getEgressProxyUrl({
    isolatedFunction,
    workspaceId,
    egress,
  }: {
    isolatedFunction: IsolatedFunction;
    workspaceId: string;
    egress: IsolatedFunctionEgress;
  }): Promise<string | undefined> {
    switch (egress.type) {
      case 'denyAll':
        return undefined;
      case 'allowlist':
        return this.lambdaNetworkService.getEgressProxyUrl({
          workspaceId,
          logicFunctionId: isolatedFunction.name,
          allowedOutboundHosts: egress.allowedOutboundHosts,
          timeoutMs: isolatedFunction.timeoutSeconds * 1_000,
        });
    }
  }
}
