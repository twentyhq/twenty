import { describe, expect, it } from 'vitest';

import { getCompanyDomain } from '../getCompanyDomain';

describe('getCompanyDomain', () => {
  it('skips free email providers', () => {
    expect(getCompanyDomain('grace@navy.example')).toBe('navy.example');
    expect(getCompanyDomain('someone@gmail.com')).toBeNull();
  });
});
