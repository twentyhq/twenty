import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { LAMBDA_SANDBOX_MAX_PAYLOAD_BYTES } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-max-payload-bytes.constant';
import {
  LambdaSandboxException,
  LambdaSandboxExceptionCode,
} from 'src/engine/core-modules/lambda-sandbox/exceptions/lambda-sandbox.exception';
import { LambdaSandboxDriverFactory } from 'src/engine/core-modules/lambda-sandbox/lambda-sandbox-driver.factory';
import { type LambdaSandboxEgress } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-egress.type';
import { type LambdaSandboxFunction } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-function.type';
import { buildFrameworkFreeHandlerBundleOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/build-framework-free-handler-bundle-or-throw.util';

@Injectable()
export class LambdaSandboxService {
  private readonly handlerCodePromisesByHandlerPath = new Map<
    string,
    Promise<string>
  >();

  constructor(
    private readonly lambdaSandboxDriverFactory: LambdaSandboxDriverFactory,
  ) {}

  canEnforce(egress: LambdaSandboxEgress): boolean {
    return this.lambdaSandboxDriverFactory
      .getCurrentDriver()
      .canEnforce(egress);
  }

  async invoke({
    sandboxFunction,
    workspaceId,
    payload,
    egress,
  }: {
    sandboxFunction: LambdaSandboxFunction;
    workspaceId: string;
    payload: unknown;
    egress: LambdaSandboxEgress;
  }): Promise<unknown> {
    const driver = this.lambdaSandboxDriverFactory.getCurrentDriver();

    if (!driver.canEnforce(egress)) {
      throw new LambdaSandboxException(
        `${sandboxFunction.name} cannot run here with egress ${egress.type}`,
        LambdaSandboxExceptionCode.EGRESS_NOT_ENFORCEABLE,
      );
    }

    const payloadByteLength = Buffer.byteLength(JSON.stringify(payload) ?? '');

    if (payloadByteLength > LAMBDA_SANDBOX_MAX_PAYLOAD_BYTES) {
      throw new LambdaSandboxException(
        `The input of ${sandboxFunction.name} is ${payloadByteLength} bytes, more than the ${LAMBDA_SANDBOX_MAX_PAYLOAD_BYTES} a sandbox accepts`,
        LambdaSandboxExceptionCode.PAYLOAD_TOO_LARGE,
      );
    }

    return driver.invoke({
      sandboxFunction,
      handlerCode: await this.getHandlerCode(sandboxFunction),
      workspaceId,
      payload,
      egress,
    });
  }

  private getHandlerCode(
    sandboxFunction: LambdaSandboxFunction,
  ): Promise<string> {
    const handlerPath = sandboxFunction.handlerPathWithoutExtension;
    const cachedHandlerCodePromise =
      this.handlerCodePromisesByHandlerPath.get(handlerPath);

    if (isDefined(cachedHandlerCodePromise)) {
      return cachedHandlerCodePromise;
    }

    const handlerCodePromise = buildFrameworkFreeHandlerBundleOrThrow({
      entryPathWithoutExtension: handlerPath,
      externalPackages: sandboxFunction.externalPackages,
      createForbiddenInputError: (forbiddenInput) =>
        new LambdaSandboxException(
          `The handler of ${sandboxFunction.name} must stay framework-free but includes ${forbiddenInput}`,
          LambdaSandboxExceptionCode.HANDLER_BUILD_FAILED,
        ),
    }).catch((error: unknown) => {
      this.handlerCodePromisesByHandlerPath.delete(handlerPath);

      throw error;
    });

    this.handlerCodePromisesByHandlerPath.set(handlerPath, handlerCodePromise);

    return handlerCodePromise;
  }
}
