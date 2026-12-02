import { describe, expect, it } from 'vitest';

import { getAccessTokenApplicationId } from '../getAccessTokenApplicationId';

const toBase64Url = (value: unknown) =>
  btoa(JSON.stringify(value))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

describe('getAccessTokenApplicationId', () => {
  it('reads the application a token was issued to', () => {
    expect(
      getAccessTokenApplicationId(
        `header.${toBase64Url({ applicationId: 'addin', sub: 'addin' })}.signature`,
      ),
    ).toBe('addin');
  });

  it('is unknown for a token it cannot read', () => {
    expect(getAccessTokenApplicationId('opaque-token')).toBeNull();
    expect(getAccessTokenApplicationId('a.not-json.b')).toBeNull();
    expect(
      getAccessTokenApplicationId(`a.${toBase64Url({ sub: 'user' })}.b`),
    ).toBeNull();
  });
});
