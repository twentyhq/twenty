import { describe, expect, it } from 'vitest';

import { createCodeChallenge } from '../createCodeChallenge';
import { createRandomToken } from '../createRandomToken';

describe('createCodeChallenge', () => {
  it('matches the RFC 7636 S256 example', async () => {
    await expect(
      createCodeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'),
    ).resolves.toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });

  it('creates URL-safe verifiers of the length PKCE requires', () => {
    const verifier = createRandomToken();

    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });
});
