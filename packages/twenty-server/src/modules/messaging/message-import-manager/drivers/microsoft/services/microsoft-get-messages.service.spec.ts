import { Test } from '@nestjs/testing';

import { ConnectedAccountProvider } from 'twenty-shared/types';

import {
  MessageImportDriverException,
  MessageImportDriverExceptionCode,
} from 'src/modules/messaging/message-import-manager/drivers/exceptions/message-import-driver.exception';
import { MicrosoftFetchByBatchService } from 'src/modules/messaging/message-import-manager/drivers/microsoft/services/microsoft-fetch-by-batch.service';
import { MicrosoftGetMessagesService } from 'src/modules/messaging/message-import-manager/drivers/microsoft/services/microsoft-get-messages.service';
import { MicrosoftMessagesImportErrorHandler } from 'src/modules/messaging/message-import-manager/drivers/microsoft/services/microsoft-messages-import-error-handler.service';
import { MicrosoftNetworkErrorHandler } from 'src/modules/messaging/message-import-manager/drivers/microsoft/services/microsoft-network-error-handler.service';

describe('MicrosoftGetMessagesService', () => {
  it.each(['Retry-After', 'retry-after'])(
    'should back off until the %s of a throttled batch request',
    async (retryAfterHeader) => {
      const module = await Test.createTestingModule({
        providers: [
          MicrosoftGetMessagesService,
          MicrosoftMessagesImportErrorHandler,
          MicrosoftNetworkErrorHandler,
          {
            provide: MicrosoftFetchByBatchService,
            useValue: {
              fetchAllByBatches: jest.fn().mockResolvedValue({
                messageIdsByBatch: [['message-id']],
                batchResponses: [
                  {
                    responses: [
                      {
                        id: '1',
                        status: 429,
                        headers: { [retryAfterHeader]: '120' },
                        body: {
                          error: {
                            code: 'ApplicationThrottled',
                            message:
                              'Application is over its MailboxConcurrency limit.',
                          },
                        },
                      },
                    ],
                  },
                ],
              }),
            },
          },
        ],
      }).compile();

      const error = await module
        .get(MicrosoftGetMessagesService)
        .getMessages(['message-id'], {
          id: 'connected-account-id',
          provider: ConnectedAccountProvider.MICROSOFT,
          handle: 'user@example.com',
          handleAliases: null,
        })
        .catch((caughtError: unknown) => caughtError);

      expect(error).toBeInstanceOf(MessageImportDriverException);
      expect((error as MessageImportDriverException).code).toBe(
        MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      );
      expect(
        (error as MessageImportDriverException).throttleRetryAfter?.getTime(),
      ).toBeGreaterThan(Date.now() + 119 * 1000);
    },
  );

  it('should back off for the longest Retry-After when several batch requests are throttled', async () => {
    const throttledResponse = (id: string, retryAfter: string) => ({
      id,
      status: 429,
      headers: { 'Retry-After': retryAfter },
      body: {
        error: {
          code: 'ApplicationThrottled',
          message: 'Application is over its MailboxConcurrency limit.',
        },
      },
    });

    const module = await Test.createTestingModule({
      providers: [
        MicrosoftGetMessagesService,
        MicrosoftMessagesImportErrorHandler,
        MicrosoftNetworkErrorHandler,
        {
          provide: MicrosoftFetchByBatchService,
          useValue: {
            fetchAllByBatches: jest.fn().mockResolvedValue({
              messageIdsByBatch: [['first-message-id', 'second-message-id']],
              batchResponses: [
                {
                  responses: [
                    throttledResponse('1', '60'),
                    throttledResponse('2', '3600'),
                  ],
                },
              ],
            }),
          },
        },
      ],
    }).compile();

    const error = await module
      .get(MicrosoftGetMessagesService)
      .getMessages(['first-message-id', 'second-message-id'], {
        id: 'connected-account-id',
        provider: ConnectedAccountProvider.MICROSOFT,
        handle: 'user@example.com',
        handleAliases: null,
      })
      .catch((caughtError: unknown) => caughtError);

    expect(error).toBeInstanceOf(MessageImportDriverException);
    expect(
      (error as MessageImportDriverException).throttleRetryAfter?.getTime(),
    ).toBeGreaterThan(Date.now() + 3599 * 1000);
  });
});
