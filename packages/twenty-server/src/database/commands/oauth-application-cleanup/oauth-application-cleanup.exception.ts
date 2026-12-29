import { msg } from '@lingui/core/macro';

import { CustomException } from 'src/utils/custom-exception';

export type OAuthApplicationCleanupExceptionCode =
  | 'AUTHORIZATIONS_RECORDED_TOO_RECENTLY'
  | 'APPLICATION_IN_USE'
  | 'STORE_CARD_IDENTIFIER_TAKEN'
  | 'CACHE_RECOMPUTE_FAILED';

export class OAuthApplicationCleanupException extends CustomException<OAuthApplicationCleanupExceptionCode> {
  constructor({
    message,
    code,
  }: {
    message: string;
    code: OAuthApplicationCleanupExceptionCode;
  }) {
    super(message, code, {
      userFriendlyMessage: msg`Unable to clean up OAuth applications.`,
    });
  }
}
