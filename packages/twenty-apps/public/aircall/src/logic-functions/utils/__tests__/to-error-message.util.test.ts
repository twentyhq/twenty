import { describe, expect, it } from 'vitest';

import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

describe('toErrorMessage', () => {
  it('should add the reason that fetch keeps in the cause', () => {
    const blocked = new Error(
      'Outbound connection to audio.example.com is not allowed',
    );

    expect(
      toErrorMessage(
        Object.assign(new TypeError('fetch failed'), { cause: blocked }),
      ),
    ).toBe(
      'fetch failed; caused by Outbound connection to audio.example.com is not allowed',
    );
  });

  it('should keep an error without a cause as it is', () => {
    expect(toErrorMessage(new Error('Boom'))).toBe('Boom');
    expect(toErrorMessage('Boom')).toBe('Boom');
  });
});
