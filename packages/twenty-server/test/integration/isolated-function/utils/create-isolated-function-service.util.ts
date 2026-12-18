import { Test } from '@nestjs/testing';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { IsolatedFunctionModule } from 'src/engine/core-modules/isolated-function/isolated-function.module';
import { IsolatedFunctionService } from 'src/engine/core-modules/isolated-function/services/isolated-function.service';

export const createIsolatedFunctionService =
  async (): Promise<IsolatedFunctionService> => {
    const testingModule = await Test.createTestingModule({
      imports: [IsolatedFunctionModule],
    })
      .useMocker((token) => {
        if (typeof token === 'function') {
          return getAppProviderByClassName(token.name);
        }

        if (typeof token === 'string') {
          return global.app.get(token);
        }
      })
      .compile();

    return testingModule.get(IsolatedFunctionService);
  };
