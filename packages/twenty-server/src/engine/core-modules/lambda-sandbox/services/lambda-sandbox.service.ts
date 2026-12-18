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
  private readonly handlerCodePromisesByName = new Map<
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
    const cachedHandlerCodePromise = this.handlerCodePromisesByName.get(
      sandboxFunction.name,
    );

    if (isDefined(cachedHandlerCodePromise)) {
      return cachedHandlerCodePromise;
    }

    const handlerCodePromise = buildFrameworkFreeHandlerBundleOrThrow({
      entryPathWithoutExtension: sandboxFunction.handlerPathWithoutExtension,
      externalPackages: sandboxFunction.externalPackages,
      createForbiddenInputError: (forbiddenInput) =>
        new LambdaSandboxException(
          `The handler of ${sandboxFunction.name} must stay framework-free but includes ${forbiddenInput}`,
          LambdaSandboxExceptionCode.HANDLER_BUILD_FAILED,
        ),
    }).catch((error: unknown) => {
      this.handlerCodePromisesByName.delete(sandboxFunction.name);

      throw error;
    });

    this.handlerCodePromisesByName.set(
      sandboxFunction.name,
      handlerCodePromise,
    );

    return handlerCodePromise;
  }
}
