import { describe, expect, it } from 'vitest';

import { buildAlloCompany } from 'src/logic-functions/utils/build-allo-company.util';

describe('buildAlloCompany', () => {
  it('should send the trimmed name and website', () => {
    expect(
      buildAlloCompany({
        name: ' Acme ',
        domainName: { primaryLinkUrl: ' https://acme.com ' },
      }),
    ).toEqual({ name: 'Acme', website: 'https://acme.com' });
  });

  it('should send no website when the company has none', () => {
    expect(
      buildAlloCompany({ name: 'Acme', domainName: { primaryLinkUrl: '' } }),
    ).toEqual({ name: 'Acme', website: null });
  });

  it('should send no company without a name', () => {
    expect(buildAlloCompany({ name: ' ', domainName: null })).toBeNull();
  });
});
