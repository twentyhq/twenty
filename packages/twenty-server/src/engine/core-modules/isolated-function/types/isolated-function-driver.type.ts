import { type IsolatedFunctionIsolation } from 'src/engine/core-modules/isolated-function/types/isolated-function-isolation.type';
import { type IsolatedFunction } from 'src/engine/core-modules/isolated-function/types/isolated-function.type';

export type IsolatedFunctionDriver = {
  canEnforce(isolation: IsolatedFunctionIsolation): boolean;
  invoke(params: {
    isolatedFunction: IsolatedFunction;
    handlerCode: string;
    workspaceId: string;
    payload: unknown;
    isolation: IsolatedFunctionIsolation;
  }): Promise<unknown>;
};
