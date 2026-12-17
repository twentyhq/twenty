import { Injectable, Logger } from '@nestjs/common';

import { MicrosoftNetworkErrorHandler } from 'src/modules/messaging/message-import-manager/drivers/microsoft/services/microsoft-network-error-handler.service';
import { parseMicrosoftMessagesImportError } from 'src/modules/messaging/message-import-manager/drivers/microsoft/utils/parse-microsoft-messages-import.util';

@Injectable()
export class MicrosoftMessagesImportErrorHandler {
  private readonly logger = new Logger(
    MicrosoftMessagesImportErrorHandler.name,
  );

  constructor(
    private readonly microsoftNetworkErrorHandler: MicrosoftNetworkErrorHandler,
  ) {}

  public handleError(
    error: Error & {
      statusCode: number;
      code?: string;
      retryAfter?: string;
      body?: unknown;
    },
  ): void {
    this.logger.error(`Error fetching messages: ${JSON.stringify(error)}`);

    const networkError = this.microsoftNetworkErrorHandler.handleError(error);

    if (networkError) {
      throw networkError;
    }

    throw parseMicrosoftMessagesImportError(error, { cause: error });
  }
}
