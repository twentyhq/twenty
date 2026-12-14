import { MessageImportDriverExceptionCode } from 'src/modules/messaging/message-import-manager/drivers/exceptions/message-import-driver.exception';
import { createMockGaxiosError } from 'src/modules/messaging/message-import-manager/drivers/gmail/mocks/create-mock-gaxios-error.util';
import { GOOGLE_502_HTML_ERROR_PAGE } from 'src/modules/messaging/message-import-manager/drivers/gmail/mocks/google-502-html-error-page.mock';
import { getGmailApiError } from 'src/modules/messaging/message-import-manager/drivers/gmail/mocks/gmail-api-error-mocks';
import { GmailMessagesImportErrorHandler } from 'src/modules/messaging/message-import-manager/drivers/gmail/services/gmail-messages-import-error-handler.service';

const messageExternalId = '123';

describe('GmailMessagesImportErrorHandler', () => {
  let handler: GmailMessagesImportErrorHandler;

  beforeEach(() => {
    handler = new GmailMessagesImportErrorHandler();
  });

  it('should handle 400 Bad Request', () => {
    const error = getGmailApiError({ code: 400 });

    expect(() => handler.handleError(error, messageExternalId)).toThrow(
      expect.objectContaining({
        code: MessageImportDriverExceptionCode.UNKNOWN,
      }),
    );
  });

  it('should handle 400 Invalid Grant', () => {
    const error = getGmailApiError({ code: 400, reason: 'invalid_grant' });

    expect(() => handler.handleError(error, messageExternalId)).toThrow(
      expect.objectContaining({
        code: MessageImportDriverExceptionCode.INSUFFICIENT_PERMISSIONS,
      }),
    );
  });

  it('should handle 400 Failed Precondition', () => {
    const error = getGmailApiError({ code: 400, reason: 'failedPrecondition' });

    expect(() => handler.handleError(error, messageExternalId)).toThrow(
      expect.objectContaining({
        code: MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      }),
    );
  });

  it('should handle 401 Invalid Credentials as temporary so the next attempt can refresh the token', () => {
    const error = getGmailApiError({ code: 401 });

    expect(() => handler.handleError(error, messageExternalId)).toThrow(
      expect.objectContaining({
        code: MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      }),
    );
  });

  it('should handle 403 Daily Limit Exceeded', () => {
    const error = getGmailApiError({ code: 403, reason: 'dailyLimit' });

    expect(() => handler.handleError(error, messageExternalId)).toThrow(
      expect.objectContaining({
        code: MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      }),
    );
  });

  it('should handle 403 User Rate Limit Exceeded', () => {
    const error = getGmailApiError({ code: 403, reason: 'userRateLimit' });

    expect(() => handler.handleError(error, messageExternalId)).toThrow(
      expect.objectContaining({
        code: MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      }),
    );
  });

  it('should handle 403 Rate Limit Exceeded', () => {
    const error = getGmailApiError({ code: 403, reason: 'rateLimit' });

    expect(() => handler.handleError(error, messageExternalId)).toThrow(
      expect.objectContaining({
        code: MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      }),
    );
  });

  it('should handle 403 Domain Policy Error as temporary', () => {
    const error = getGmailApiError({ code: 403, reason: 'domainPolicy' });

    expect(() => handler.handleError(error, messageExternalId)).toThrow(
      expect.objectContaining({
        code: MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      }),
    );
  });

  it('should handle 404 Not Found by returning silently', () => {
    const error = getGmailApiError({ code: 404 });

    expect(() => handler.handleError(error, messageExternalId)).not.toThrow();
  });

  it('should handle 410 Gone by returning silently', () => {
    const error = getGmailApiError({ code: 410 });

    expect(() => handler.handleError(error, messageExternalId)).not.toThrow();
  });

  it('should handle 429 Too Many Requests', () => {
    const error = getGmailApiError({ code: 429 });

    expect(() => handler.handleError(error, messageExternalId)).toThrow(
      expect.objectContaining({
        code: MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      }),
    );
  });

  it('should handle 500 Backend Error', () => {
    const error = getGmailApiError({ code: 500 });

    expect(() => handler.handleError(error, messageExternalId)).toThrow(
      expect.objectContaining({
        code: MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      }),
    );
  });

  it("should handle Google's 502 HTML error page as temporary with a readable message", () => {
    const error = createMockGaxiosError({
      message: GOOGLE_502_HTML_ERROR_PAGE,
      status: 502,
      statusText: 'Bad Gateway',
      data: GOOGLE_502_HTML_ERROR_PAGE,
    });

    expect(() => handler.handleError(error, messageExternalId)).toThrow(
      expect.objectContaining({
        code: MessageImportDriverExceptionCode.TEMPORARY_ERROR,
        message: 'Gmail API returned an HTML error page (HTTP 502 Bad Gateway)',
      }),
    );
  });

  it.each([500, 503, 504])(
    'should handle a %i plain-text response as temporary',
    (status) => {
      const error = createMockGaxiosError({
        message: 'Service Unavailable',
        status,
        statusText: 'Service Unavailable',
        data: 'Service Unavailable',
      });

      expect(() => handler.handleError(error, messageExternalId)).toThrow(
        expect.objectContaining({
          code: MessageImportDriverExceptionCode.TEMPORARY_ERROR,
          message: `Gmail API returned a non-JSON response (HTTP ${status} Service Unavailable)`,
        }),
      );
    },
  );
});
