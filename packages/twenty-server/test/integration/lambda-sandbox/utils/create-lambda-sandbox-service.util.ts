import { Test } from '@nestjs/testing';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { LambdaSandboxModule } from 'src/engine/core-modules/lambda-sandbox/lambda-sandbox.module';
import { LambdaSandboxService } from 'src/engine/core-modules/lambda-sandbox/services/lambda-sandbox.service';

export const createLambdaSandboxService =
  async (): Promise<LambdaSandboxService> => {
    const testingModule = await Test.createTestingModule({
      imports: [LambdaSandboxModule],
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

    return testingModule.get(LambdaSandboxService);
  };
