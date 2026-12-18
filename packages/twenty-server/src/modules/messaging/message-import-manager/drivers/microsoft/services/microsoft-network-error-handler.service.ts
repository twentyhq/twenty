import { Injectable, Logger } from '@nestjs/common';

import { z } from 'zod';

import {
  MessageImportDriverException,
  MessageImportDriverExceptionCode,
} from 'src/modules/messaging/message-import-manager/drivers/exceptions/message-import-driver.exception';
import { isMicrosoftClientTemporaryError } from 'src/modules/messaging/message-import-manager/drivers/microsoft/utils/is-temporary-error.utils';

@Injectable()
export class MicrosoftNetworkErrorHandler {
  private readonly logger = new Logger(MicrosoftNetworkErrorHandler.name);

  public handleError(
    error: Error & {
      code?: string;
      body?: unknown;
    },
  ): MessageImportDriverException | null {
    const parsedBody = z.string().safeParse(error.body);
    const isTemporaryError =
      parsedBody.success && isMicrosoftClientTemporaryError(parsedBody.data);

    if (isTemporaryError) {
      return new MessageImportDriverException(
        `code: ${error.code} - body: ${parsedBody.data}`,
        MessageImportDriverExceptionCode.TEMPORARY_ERROR,
        { cause: error },
      );
    }

    return null;
  }
}
