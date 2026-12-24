import { type ArgumentsHost } from '@nestjs/common';

import { type HttpExceptionHandlerService } from 'src/engine/core-modules/exception-handler/http-exception-handler.service';
import { RouteTriggerRestApiExceptionFilter } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/route/exceptions/route-trigger-rest-api-exception-filter';
import {
  RouteTriggerException,
  RouteTriggerExceptionCode,
} from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/route/exceptions/route-trigger.exception';

describe('RouteTriggerRestApiExceptionFilter', () => {
  const handleError = jest.fn();
  const response = { set: jest.fn() };
  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;

  const filter = new RouteTriggerRestApiExceptionFilter({
    handleError,
  } as unknown as HttpExceptionHandlerService);

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('answers 429 with the rate limit headers when the exhausted limit is known', () => {
    const exception = new RouteTriggerException(
      'Logic function route rate limit reached',
      RouteTriggerExceptionCode.RATE_LIMIT_EXCEEDED,
      {
        exhaustedRateLimit: {
          limitValue: 120,
          remaining: 0,
          retryAfterMs: 4200,
        },
      },
    );

    filter.catch(exception, host);

    expect(response.set).toHaveBeenCalledWith({
      'Retry-After': '5',
      'X-RateLimit-Limit': '120',
      'X-RateLimit-Remaining': '0',
      'X-RateLimit-Reset': String(
        new Date('2026-01-01T00:00:05.000Z').getTime() / 1000,
      ),
    });
    expect(handleError).toHaveBeenCalledWith(exception, response, 429);
  });

  it('answers 429 without rate limit headers when the exhausted limit is unknown', () => {
    const exception = new RouteTriggerException(
      'Logic function execution failed',
      RouteTriggerExceptionCode.RATE_LIMIT_EXCEEDED,
    );

    filter.catch(exception, host);

    expect(response.set).not.toHaveBeenCalled();
    expect(handleError).toHaveBeenCalledWith(exception, response, 429);
  });
});
