import { LAMBDA_SANDBOX_INVOKE_TIMEOUT_MARGIN_MS } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-invoke-timeout-margin-ms.constant';
import { LAMBDA_SANDBOX_MAX_INVOKE_PAYLOAD_BYTES } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-max-invoke-payload-bytes.constant';
import {
  LambdaSandboxException,
  LambdaSandboxExceptionCode,
} from 'src/engine/core-modules/lambda-sandbox/exceptions/lambda-sandbox.exception';
import { type LambdaSandboxDriver } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-driver.type';
import { type LambdaSandboxEgress } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-egress.type';
import { type LambdaSandboxInvocation } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-invocation.type';
import { type LambdaSandboxFunction } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-function.type';
import { type LambdaNetworkService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-network.service';
import { type LambdaToolFunctionsService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-tool-functions.service';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';

export class AwsLambdaSandboxDriver implements LambdaSandboxDriver {
  constructor(
    private readonly lambdaToolFunctionsService: LambdaToolFunctionsService,
    private readonly lambdaNetworkService: LambdaNetworkService,
  ) {}

  // Without the VPC, a Lambda reaches the internet directly and the egress proxy cannot filter it
  canEnforce(): boolean {
    return this.lambdaToolFunctionsService.isSystemFunctionVpcConfigured();
  }

  async invoke({
    sandboxFunction,
    handlerCode,
    workspaceId,
    payload,
    egress,
  }: {
    sandboxFunction: LambdaSandboxFunction;
    handlerCode: string;
    workspaceId: string;
    payload: unknown;
    egress: LambdaSandboxEgress;
  }): Promise<unknown> {
    const invocation: LambdaSandboxInvocation<unknown> = {
      payload,
      egressProxyUrl: await this.getEgressProxyUrl({
        sandboxFunction,
        workspaceId,
        egress,
      }),
    };

    const invocationByteLength = Buffer.byteLength(JSON.stringify(invocation));

    if (invocationByteLength > LAMBDA_SANDBOX_MAX_INVOKE_PAYLOAD_BYTES) {
      throw new LambdaSandboxException(
        `The input of ${sandboxFunction.name} is ${invocationByteLength} bytes, more than the ${LAMBDA_SANDBOX_MAX_INVOKE_PAYLOAD_BYTES} a Lambda accepts`,
        LambdaSandboxExceptionCode.PAYLOAD_TOO_LARGE,
      );
    }

    const resultPayload = await this.lambdaToolFunctionsService
      .invokeTenantIsolatedToolFunction({
        toolFunction: {
          functionNamePrefix: sandboxFunction.name,
          handlerCode,
          memoryMb: sandboxFunction.memoryMb,
          timeoutSeconds: sandboxFunction.timeoutSeconds,
          invokeTimeoutMs:
            sandboxFunction.timeoutSeconds * 1_000 +
            LAMBDA_SANDBOX_INVOKE_TIMEOUT_MARGIN_MS,
        },
        tenantId: workspaceId,
        payload: invocation,
      })
      .catch((error: unknown) => {
        const isTimeout =
          error instanceof LogicFunctionException &&
          error.code ===
            LogicFunctionExceptionCode.LOGIC_FUNCTION_EXECUTION_TIMEOUT;

        throw new LambdaSandboxException(
          `${sandboxFunction.name} did not complete in its Lambda`,
          isTimeout
            ? LambdaSandboxExceptionCode.TIMED_OUT
            : LambdaSandboxExceptionCode.INVOKE_FAILED,
        );
      });

    return JSON.parse(resultPayload);
  }

  private async getEgressProxyUrl({
    sandboxFunction,
    workspaceId,
    egress,
  }: {
    sandboxFunction: LambdaSandboxFunction;
    workspaceId: string;
    egress: LambdaSandboxEgress;
  }): Promise<string | undefined> {
    switch (egress.type) {
      case 'denyAll':
        return undefined;
      case 'allowlist':
        return this.lambdaNetworkService.getEgressProxyUrl({
          workspaceId,
          logicFunctionId: sandboxFunction.name,
          allowedOutboundHosts: egress.allowedOutboundHosts,
          timeoutMs: sandboxFunction.timeoutSeconds * 1_000,
        });
    }
  }
}
