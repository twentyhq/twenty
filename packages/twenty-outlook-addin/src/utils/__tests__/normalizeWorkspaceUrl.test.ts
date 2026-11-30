import { describe, expect, it } from 'vitest';

import { normalizeWorkspaceUrl } from '../normalizeWorkspaceUrl';

describe('normalizeWorkspaceUrl', () => {
  it('adds https and drops the trailing slash', () => {
    expect(normalizeWorkspaceUrl(' acme.twenty.com/ ')).toBe(
      'https://acme.twenty.com',
    );
  });

  it('accepts plain http on localhost', () => {
    expect(normalizeWorkspaceUrl('http://localhost:3000')).toBe(
      'http://localhost:3000',
    );
  });

  it.each([
    'http://acme.twenty.com',
    'https://acme.twenty.com/objects/people',
    'https://acme.twenty.com?x=1',
    'https://user:pass@acme.twenty.com',
    'not a url',
  ])('rejects %s', (value) => {
    expect(() => normalizeWorkspaceUrl(value)).toThrow(
      'Enter your Twenty workspace URL',
    );
  });
});
