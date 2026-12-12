import { redactSecretValues } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/redact-secret-values.util';

describe('redactSecretValues', () => {
  it('redacts every occurrence of each secret value', () => {
    expect(
      redactSecretValues({
        text: 'Authorization: Token recall-api-key-123, retrying with recall-api-key-123',
        secretValues: ['recall-api-key-123'],
      }),
    ).toBe('Authorization: Token [REDACTED], retrying with [REDACTED]');
  });

  it('leaves values too short to tell apart from ordinary text', () => {
    expect(
      redactSecretValues({
        text: 'region us-west, retries 3',
        secretValues: ['3', 'us-west'],
      }),
    ).toBe('region us-west, retries 3');
  });

  it('redacts a secret that contains another one as a whole', () => {
    expect(
      redactSecretValues({
        text: 'key whsec_signing-secret',
        secretValues: ['signing-secret', 'whsec_signing-secret'],
      }),
    ).toBe('key [REDACTED]');
  });

  it('redacts a token from an earlier invocation that is not in the list', () => {
    const earlierInvocationToken =
      'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhcHBsaWNhdGlvbiJ9.c2lnbmF0dXJlLXZhbHVl';

    expect(
      redactSecretValues({
        text: `401 for Bearer ${earlierInvocationToken}`,
        secretValues: ['current-invocation-token'],
      }),
    ).toBe('401 for Bearer [REDACTED]');
  });

  it('redacts a secret as it appears in serialized JSON', () => {
    const secretValue = 'pass"word\\value';

    expect(
      redactSecretValues({
        text: JSON.stringify({ errorMessage: `bad password ${secretValue}` }),
        secretValues: [secretValue],
      }),
    ).toBe('{"errorMessage":"bad password [REDACTED]"}');
  });

  it('redacts a whole token even when a secret is only its prefix', () => {
    const token =
      'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhcHBsaWNhdGlvbiJ9.c2lnbmF0dXJlLXZhbHVl';

    expect(
      redactSecretValues({
        text: `token ${token}`,
        secretValues: ['eyJhbGciOiJIUzI1NiJ9'],
      }),
    ).toBe('token [REDACTED]');
  });

  it('withholds the whole text when the list of secrets could not be read', () => {
    expect(
      redactSecretValues({ text: 'output with a secret', secretValues: null }),
    ).toBe('[REDACTED]');
  });

  it('returns the text unchanged when there is no secret', () => {
    expect(
      redactSecretValues({ text: 'nothing to hide', secretValues: [] }),
    ).toBe('nothing to hide');
  });
});
