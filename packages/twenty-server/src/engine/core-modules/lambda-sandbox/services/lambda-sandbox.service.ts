import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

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
    const payloadByteLength = Buffer.byteLength(JSON.stringify(payload) ?? '');

    if (payloadByteLength > 5_500_000) {
      throw new LambdaSandboxException(
        `The input of ${sandboxFunction.name} is ${payloadByteLength} bytes, more than the 5.5 MB a sandbox accepts`,
        LambdaSandboxExceptionCode.PAYLOAD_TOO_LARGE,
      );
    }

    return this.lambdaSandboxDriverFactory.getCurrentDriver().invoke({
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
