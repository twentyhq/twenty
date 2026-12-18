import { setGlobalProxyFromEnv } from 'http';

import { isUndefined } from '@sniptt/guards';

import { type IsolatedFunctionInvocation } from 'src/engine/core-modules/isolated-function/types/isolated-function-invocation.type';

export const defineIsolatedFunctionHandler =
  <TPayload, TResult>(handler: (payload: TPayload) => Promise<TResult>) =>
  async ({
    payload,
    egressProxyUrl,
  }: IsolatedFunctionInvocation<TPayload>): Promise<TResult> => {
    if (isUndefined(egressProxyUrl)) {
      return handler(payload);
    }

    // A warm environment serves the next invocation, which may carry another token or none
    const restoreGlobalProxy = setGlobalProxyFromEnv({
      HTTP_PROXY: egressProxyUrl,
      HTTPS_PROXY: egressProxyUrl,
      NO_PROXY: '',
    });

    try {
      return await handler(payload);
    } finally {
      restoreGlobalProxy();
    }
  };
