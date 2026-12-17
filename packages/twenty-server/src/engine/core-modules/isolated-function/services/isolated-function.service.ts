import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import {
  IsolatedFunctionException,
  IsolatedFunctionExceptionCode,
} from 'src/engine/core-modules/isolated-function/exceptions/isolated-function.exception';
import { IsolatedFunctionDriverFactory } from 'src/engine/core-modules/isolated-function/isolated-function-driver.factory';
import { type IsolatedFunctionIsolation } from 'src/engine/core-modules/isolated-function/types/isolated-function-isolation.type';
import { type IsolatedFunction } from 'src/engine/core-modules/isolated-function/types/isolated-function.type';
import { buildFrameworkFreeHandlerBundleOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-framework-free-handler-bundle-or-throw.util';

@Injectable()
export class IsolatedFunctionService {
  private readonly handlerCodePromisesByName = new Map<
    string,
    Promise<string>
  >();

  constructor(
    private readonly isolatedFunctionDriverFactory: IsolatedFunctionDriverFactory,
  ) {}

  canEnforce(isolation: IsolatedFunctionIsolation): boolean {
    return this.isolatedFunctionDriverFactory
      .getCurrentDriver()
      .canEnforce(isolation);
  }

  async invoke({
    isolatedFunction,
    workspaceId,
    payload,
    isolation,
  }: {
    isolatedFunction: IsolatedFunction;
    workspaceId: string;
    payload: unknown;
    isolation: IsolatedFunctionIsolation;
  }): Promise<unknown> {
    const driver = this.isolatedFunctionDriverFactory.getCurrentDriver();

    if (!driver.canEnforce(isolation)) {
      throw new IsolatedFunctionException(
        `${isolatedFunction.name} cannot run here with egress ${isolation.egress.type}`,
        IsolatedFunctionExceptionCode.ISOLATION_NOT_ENFORCEABLE,
      );
    }

    return driver.invoke({
      isolatedFunction,
      handlerCode: await this.getHandlerCode(isolatedFunction),
      workspaceId,
      payload,
      isolation,
    });
  }

  private getHandlerCode(isolatedFunction: IsolatedFunction): Promise<string> {
    const cachedHandlerCodePromise = this.handlerCodePromisesByName.get(
      isolatedFunction.name,
    );

    if (isDefined(cachedHandlerCodePromise)) {
      return cachedHandlerCodePromise;
    }

    const handlerCodePromise = buildFrameworkFreeHandlerBundleOrThrow({
      entryPathWithoutExtension: isolatedFunction.handlerPathWithoutExtension,
      externalPackages: isolatedFunction.externalPackages,
      createForbiddenInputError: (forbiddenInput) =>
        new IsolatedFunctionException(
          `The handler of ${isolatedFunction.name} must stay framework-free but includes ${forbiddenInput}`,
          IsolatedFunctionExceptionCode.HANDLER_BUILD_FAILED,
        ),
    }).catch((error: unknown) => {
      this.handlerCodePromisesByName.delete(isolatedFunction.name);

      throw error;
    });

    this.handlerCodePromisesByName.set(
      isolatedFunction.name,
      handlerCodePromise,
    );

    return handlerCodePromise;
  }
}
