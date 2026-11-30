import { describe, expect, it } from 'vitest';

import { createRandomToken } from '../createRandomToken';

describe('createRandomToken', () => {
  it('creates URL-safe verifiers of the length PKCE requires', () => {
    const verifier = createRandomToken();

    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });
});
